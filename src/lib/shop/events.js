import { randomBytes } from 'node:crypto';
import { read,save,list } from './store.js';

export const id = () => randomBytes(16).toString('hex');
export const valid = v => typeof v==='string' && /^[a-f0-9]{32}$/.test(v);
export function check(ok,status=400) {
  if(!ok) throw Object.assign(new Error('Invalid shop request'),{status});
}
export const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Denver'}).format(new Date());
export const open = e => !!e?.published && (!e.expires || e.expires>=today());
export const allowed = (e,cookies) => open(e) && (!e.private || cookies.get('event_'+e.id)?.value===e.pass);
export const photoURL = (event,photo) => '/api/shop/preview?event='+event+'&photo='+photo;

export async function events() {
  return (await list('event/')).sort((a,b)=>b.date.localeCompare(a.date));
}
export async function getEvent(key) {
  check(valid(key),404);
  const row=await read('event/'+key);
  check(row.value,404);
  return row;
}
export async function commit(event,etag) {
  check(await save('event/'+event.id,event,etag),409);
}
const isDate = d => typeof d==='string' && /^\d{4}-\d{2}-\d{2}$/.test(d)
  && !isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0,10)===d;

export async function edit(input) {
  const row=input.id? await getEvent(input.id):{};
  const e=row.value || {id:id(),pass:id(),code:randomBytes(8).toString('hex').toUpperCase(),photos:[],published:false};
  check(typeof input.name==='string' && input.name.trim() && input.name.length<=100);
  check(typeof input.place==='string' && input.place.length<=100);
  check(isDate(input.date) && (!input.expires || isDate(input.expires)));
  check(!input.published || !input.expires || input.expires >= today());
  check(Number.isSafeInteger(input.price) && (input.price===0 || input.price>=50) && input.price<=100000);
  check(typeof input.private==='boolean' && typeof input.published==='boolean');
  check(input.price>0 || input.private);
  check(!input.published || e.photos.length>0);
  if(input.rotate || input.private!==e.private){
    e.pass=id();
    e.code=randomBytes(8).toString('hex').toUpperCase();
  }
  if(input.cover) check(e.photos.some(p=>p.id===input.cover));
  Object.assign(e,{name:input.name.trim(),place:input.place.trim(),date:input.date,
    expires:input.expires||'',price:input.price,bundles:input.bundles===true,private:input.private,published:input.published,
    cover:input.cover||e.photos[0]?.id||''});
  await commit(e,row.etag);
  return e;
}
