// Local integration test using the Stripe SDK's webhook test helper.
// Stripe Checkout, blob storage and outgoing email are replaced in this process only.
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import test from 'node:test';
import Stripe from 'stripe';

const data=new Map();
let session;
const provider=new Stripe('sk_test_offline');
const secret='whsec_offline';
globalThis.shopFixture={
  store:data,
  webhookSecret:secret,
  stripe:{
    webhooks:provider.webhooks,
    checkout:{sessions:{
      create:async input=>{
        assert.equal(input.line_items[0].price_data.unit_amount,2500);
        assert.equal(input.success_url,'https://shop.example/es/events#checkout={CHECKOUT_SESSION_ID}');
        session={id:'cs_test_example000001',mode:'payment',currency:'usd',amount_total:2500,
          metadata:input.metadata,payment_status:'unpaid',customer_details:{email:'example@example.org'}};
        return {...session,url:'https://checkout.example/'};
      },
      retrieve:async()=>session
    }}
  }
};
const stubs={
  'astro:env/server':"export const getSecret=k=>k==='STRIPE_WEBHOOK_SECRET'?globalThis.shopFixture.webhookSecret:'fixture'",
  './store.js':`export const home=()=>'https://shop.example';
    const rows=globalThis.shopFixture.store;
    export const read=async key=>({value:rows.get(key)});
    export const list=async()=>[];
    export const save=async(key,value)=>{if(rows.has(key))return false;rows.set(key,value);return true};`,
  stripe:'export default class {constructor(){return globalThis.shopFixture.stripe}}'
};
const hooks=registerHooks({
  resolve(spec,context,next){
    if(context.parentURL?.includes('/lib/shop/')&&Object.hasOwn(stubs,spec)){
      return {url:'data:text/javascript,'+encodeURIComponent(stubs[spec]),shortCircuit:true};
    }
    return next(spec,context);
  },
  load(url,context,next){
    const result=next(url,context);
    if(url.endsWith('/lib/shop/orders.js'))return {...result,source:result.source.toString().replaceAll('import.meta.env.DEV','false')};
    return result;
  }
});
const {checkout,receipt,webhook}=await import('../src/lib/shop/orders.js');
hooks.deregister();

test('purchase, verified callback, receipt, email retry and expiry',async t=>{
  const mailbox=[];
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(url,'https://api.resend.com/emails');
    mailbox.push(JSON.parse(options.body));
    return new Response(null,{status:200});
  });
  const event={id:'event',name:'Sample',price:1000,bundles:true,photos:['a','b','c','d'].map(id=>({id}))};
  const selection={photos:['a','b','c'],expected:2500,es:true};
  await assert.rejects(checkout(event,{...selection,expected:500}),{status:409});
  await checkout(event,selection);
  await assert.rejects(receipt(session.id),{status:403});
  function callback(signed=true){
    const payload=JSON.stringify({type:'checkout.session.completed',data:{object:session}});
    const signature=provider.webhooks.generateTestHeaderString({payload,secret});
    return new Request('https://shop.example/api/shop/webhook',{method:'POST',body:payload,
      headers:{'stripe-signature':signed?signature:''}});
  }
  session.payment_status='paid';
  await assert.rejects(webhook(callback(false)),{status:400});
  assert.equal(mailbox.length,0);
  const {token}=await receipt(session.id);
  const paid=data.get('paid/'+token);
  assert.equal(paid.photos.length,3);
  await webhook(callback());
  await webhook(callback());
  assert.equal(mailbox.length,1);
  assert(mailbox[0].text.includes('https://shop.example/es/events#download='+token));
  assert.equal(paid.expires-paid.paid,7*86400000);
  paid.expires=1;
  await assert.rejects(receipt(session.id),{status:410});
});
