import {totalCents} from './pricing.js';

export function quote(event,ids) {
  if(!event.price || !Array.isArray(ids) || !ids.length) return null;
  const selected=new Set(ids);
  const photos=event.photos.filter(p=>selected.has(p.id));
  if(photos.length!==ids.length) return null;
  return {photos,amount:totalCents(event.price,photos.length,event.bundles)};
}

export function matchesPayment(pending,session){
  return !!pending && pending.id===session.metadata?.reflectionsOrder &&
    session.id===pending.session && session.payment_status==='paid' &&
    session.mode==='payment' && session.currency==='usd' && session.amount_total===pending.amount;
}

export function purchasedFile(order,photo,part,now=Date.now()) {
  if(!order || !(order.expires>now))return null;
  const item=order.photos.find(p=>p.id===photo);
  if(!item || !Number.isInteger(part) || part<0 || part>=item.parts)return null;
  return item;
}
