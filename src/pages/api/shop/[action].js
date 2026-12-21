import { authorized,sameOriginJson } from '../../../lib/calendarAuth';
import { allowed,edit,check,commit,events,getEvent,open,valid } from '../../../lib/shop/events';
import { read } from '../../../lib/shop/store';
import { purchasedFile } from '../../../lib/shop/purchase';

const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'};
const json=data=>Response.json(data,{headers});
const bytes=(data,type)=>new Response(data,{headers:{...headers,'Content-Type':type}});

export async function ALL({request,params,url,cookies,site}){
  try {
    const {action}=params;
    const admin=await authorized(cookies);
    if(request.method==='GET'){
      if(action==='qr'){
        check(admin,403);
        const {value:e}=await getEvent(url.searchParams.get('event'));
        const QR=(await import('qrcode')).default;
        const link=new URL('/events?event='+e.id,site||url).href;
        return bytes(await QR.toBuffer(link,{width:800,margin:4}),'image/png');
      }
      check(action==='preview',404);
      const {value:e}=await getEvent(url.searchParams.get('event'));
      const photo=url.searchParams.get('photo');
      check((allowed(e,cookies)||admin) && e.photos.some(p=>p.id===photo),404);
      const image=await read((url.searchParams.has('thumb')?'thumb/':'preview/')+e.id+'/'+photo,true);
      check(image.value,404);
      return bytes(image.value,'image/webp');
    }
    check(request.method==='POST',405);
    if(action==='webhook'){
      await (await import('../../../lib/shop/orders')).webhook(request);
      return json({received:true});
    }
    if(action==='upload'){
      check(admin && request.headers.get('origin')===url.origin &&
        request.headers.get('content-type')==='application/octet-stream',403);
      return json(await (await import('../../../lib/shop/images')).upload(request,url));
    }
    check(sameOriginJson(request),403);
    const data=await request.json().catch(()=>null);
    check(data && typeof data==='object');
    if(action==='edit'){
      check(admin,403);
      return json(await edit(data));
    }
    if(action==='hide'){
      check(admin,403);
      const {value:e,etag}=await getEvent(data.event);
      check(e.photos.some(p=>p.id===data.photo),404);
      e.photos=e.photos.filter(p=>p.id!==data.photo);
      if(e.cover===data.photo) e.cover=e.photos[0]?.id||'';
      if(!e.photos.length) e.published=false;
      await commit(e,etag);
      return json({ok:true});
    }
    if(action==='unlock'){
      check(typeof data.code==='string');
      const code=data.code.replace(/[\s-]/g,'').toUpperCase();
      check(/^[A-F0-9]{16}$/.test(code),404);
      const e=(await events()).find(item=>item.code===code && open(item));
      check(e,404);
      cookies.set('event_'+e.id,e.pass,{httpOnly:true,sameSite:'lax',path:'/',secure:import.meta.env.PROD,maxAge:86400});
      return json({event:e.id});
    }
    if(action==='checkout'){
      const {value:e}=await getEvent(data.event);
      check(allowed(e,cookies),403);
      return json(await (await import('../../../lib/shop/orders')).checkout(e,data,url));
    }
    if(action==='receipt') return json(await (await import('../../../lib/shop/orders')).receipt(data.session));
    if(action==='order'||action==='download'){
      let source;
      if(data.token){
        check(valid(data.token),403);
        source=(await read('paid/'+data.token)).value;
        check(source && source.expires>Date.now(),403);
      } else {
        const {value:e}=await getEvent(data.event);
        check(allowed(e,cookies) && e.private && e.price===0,403);
        source={event:e.id,photos:e.photos,expires:Infinity};
      }
      if(action==='order') return json({name:source.name,event:source.event,photos:source.photos,expires:source.expires});
      const p=purchasedFile(source,data.photo,data.part);
      check(p,403);
      const {partKey}=await import('../../../lib/shop/images');
      const file=await read(partKey(source.event,p.id,data.part),true);
      check(file.value,404);
      return bytes(file.value,'application/octet-stream');
    }
    return new Response(null,{status:404});
  }catch(error){
    const status=error.status || 500;
    if(status>=500) console.error('Shop operation failed',params.action,error.name);
    return new Response(null,{status,headers});
  }
}
