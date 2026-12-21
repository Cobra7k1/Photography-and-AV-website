import test from 'node:test';
import assert from 'node:assert/strict';
import {quote,matchesPayment,purchasedFile} from '../src/lib/shop/purchase.js';

const photos=Array.from({length:12},(_,i)=>({id:'photo'+i,parts:2}));
const event={price:1000,bundles:true,photos};
const ids=photos.map(p=>p.id);
test('price is calculated from the selected catalog records',()=>{
  for(const [count,amount] of [[1,1000],[3,2500],[5,3500],[10,5500],[12,7500]]){
    assert.equal(quote(event,ids.slice(0,count)).amount,amount);
  }
  assert.equal(quote({...event,bundles:false},ids).amount,12000);
  assert.equal(quote(event,['other']),null);
  assert.equal(quote(event,['photo2','photo2']),null);
  assert.equal(quote(event,[]),null);
});
test('only a matching paid Stripe session releases the order',()=>{
  const pending={session:'checkout',id:'order',amount:2500};
  const session={metadata:{reflectionsOrder:'order'},id:'checkout',payment_status:'paid',mode:'payment',currency:'usd',amount_total:2500};
  assert(matchesPayment(pending,session));
  for(const patch of [{id:'another'},{payment_status:'unpaid'},{mode:'setup'},{currency:'eur'},{amount_total:1},{metadata:{}}]){
    assert(!matchesPayment(pending,{...session,...patch}));
  }
});
test('delivery is limited to purchased photos, valid chunks and unexpired links',()=>{
  const order={expires:500,...quote(event,[ids[1]])};
  assert.equal(purchasedFile(order,ids[1],1,499),photos[1]);
  assert.equal(purchasedFile(order,ids[1],1,500),null);
  assert.equal(purchasedFile(order,ids[2],1,499),null);
  for(const index of [-1,2,0.5])assert.equal(purchasedFile(order,ids[1],index,499),null);
});
