import { getSecret } from 'astro:env/server';
import Stripe from 'stripe';
import { home,read,save } from './store.js';
import { check,id,valid } from './events.js';
import { quote,matchesPayment } from './purchase.js';

export const configured=()=>!!(getSecret('STRIPE_SECRET_KEY') && getSecret('STRIPE_WEBHOOK_SECRET')
  && getSecret('RESEND_API_KEY') && getSecret('STORE_FROM_EMAIL') && (import.meta.env.DEV || home().startsWith('https://')));
function stripe(){
  check(configured(),503);
  return new Stripe(getSecret('STRIPE_SECRET_KEY'),{maxNetworkRetries:1,timeout:10000});
}

export async function checkout(event,input,url){
  const provider=stripe();
  const selection=quote(event,input.photos);
  check(selection);
  const {photos,amount}=selection;
  check(amount===input.expected && amount<=99999999,409);
  const order={id:id(),event:event.id,name:event.name,photos,amount,es:input.es===true};
  const base=(import.meta.env.DEV?url.origin:home())+(order.es?'/es':'')+'/events';
  const session=await provider.checkout.sessions.create({
    mode:'payment',locale:order.es?'es':'en',payment_method_types:['card'],
    metadata:{reflectionsOrder:order.id},
    payment_intent_data:{metadata:{reflectionsOrder:order.id}},
    success_url:base+'#checkout={CHECKOUT_SESSION_ID}',
    cancel_url:base+'?event='+event.id,
    line_items:[{quantity:1,price_data:{currency:'usd',unit_amount:amount,product_data:{
      name:event.name,description:order.es?`${photos.length} fotos digitales`:`${photos.length} digital photos`
    }}}]
  });
  check(await save('pending/'+order.id,{...order,session:session.id}),409);
  return {url:session.url};
}

export async function fulfill(session) {
  const key=session.metadata?.reflectionsOrder;
  check(valid(key),404);
  const {value:pending}=await read('pending/'+key);
  check(matchesPayment(pending,session),403);
  const path='paid/'+key;
  let {value:order}=await read(path);
  if(!order){
    const paid=Date.now();
    await save(path,{...pending,paid,expires:paid+7*86400000});
    order=(await read(path)).value;
  }
  return order;
}

export async function receipt(sessionId){
  check(typeof sessionId==='string' && /^cs_(live|test)_[a-zA-Z0-9]{10,250}$/.test(sessionId));
  const order=await fulfill(await stripe().checkout.sessions.retrieve(sessionId));
  check(order.expires>Date.now(),410);
  return {token:order.id};
}

export async function webhook(request){
  const provider=stripe();
  let notification;
  try{
    notification=provider.webhooks.constructEvent(await request.text(),request.headers.get('stripe-signature')||'',getSecret('STRIPE_WEBHOOK_SECRET'));
  }catch{check(false,400)}
  if(!['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(notification.type)) return;
  const session=notification.data.object;
  if(!session.metadata?.reflectionsOrder || session.payment_status!=='paid') return;
  const order=await fulfill(session);
  if((await read('sent/'+order.id)).value) return;
  const to=session.customer_details?.email;
  check(to && home() && order.expires>Date.now(),503);
  const link=home()+(order.es?'/es':'')+'/events#download='+order.id;
  const result=await fetch('https://api.resend.com/emails',{
    method:'POST',headers:{'Authorization':'Bearer '+getSecret('RESEND_API_KEY'),
    'Content-Type':'application/json','Idempotency-Key':'reflections-'+order.id},
    body:JSON.stringify({from:getSecret('STORE_FROM_EMAIL'),to:[to],
      subject:order.es?'Tus fotos de Reflections':'Your Reflections photos',
      text:order.es?`Gracias por tu compra. Descarga tus fotos de ${order.name} durante los próximos 7 días. Guarda este enlace privado.\n\n${link}`:
        `Thank you for your purchase. Download your photos from ${order.name} within 7 days. Keep this link private.\n\n${link}`})
  });
  check(result.ok,502);
  await save('sent/'+order.id,{sent:Date.now()});
}
