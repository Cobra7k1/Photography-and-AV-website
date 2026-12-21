import sharp from 'sharp';
import {check,commit,getEvent,valid} from './events.js';
import {read,save} from './store.js';

export const partSize=3*1024*1024;
export const partKey=(event,photo,n)=>'original/'+event+'/'+photo+'/'+n;
export async function upload(request,url) {
  const params=url.searchParams;
  const key=params.get('event'), photo=params.get('photo');
  const n=Number(params.get('part')), total=Number(params.get('total'));
  check(valid(photo) && Number.isInteger(total) && total>=1 && total<=10);
  check(Number.isInteger(n) && n>=0 && n<total);
  const {value:event,etag}=await getEvent(key);
  check(!event.photos.some(p=>p.id===photo),409);
  check(Number(request.headers.get('content-length'))<=partSize,413);
  const bytes=Buffer.from(await request.arrayBuffer());
  check(bytes.length && bytes.length<=partSize && (n===total-1 || bytes.length===partSize));
  const path=partKey(key,photo,n);
  if (!await save(path,bytes)) check((await read(path,true)).value.equals(bytes),409);
  if (n+1<total) return {part:n};
  const chunks=[];
  for(let i=0;i<total;i++){
    const data=i===n?bytes:(await read(partKey(key,photo,i),true)).value;
    check(data,409);
    chunks.push(data);
  }
  const original=Buffer.concat(chunks);
  const image=sharp(original,{limitInputPixels:85000000,failOn:'error'});
  const info=await image.metadata().catch(()=>null);
  check(['jpeg','png','webp'].includes(info?.format) && !info.pages,415);
  const scaled=await image.rotate().resize(1100,1100,{fit:'inside',withoutEnlargement:true})
    .jpeg().toBuffer({resolveWithObject:true});
  const {width,height}=scaled.info;
  // Vector monogram is part of the preview pixels, even without server fonts.
  const mark=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 800 ${height*800/width}">
    <defs><pattern id="logo" width="194" height="132" patternUnits="userSpaceOnUse" patternTransform="rotate(-25)">
    <g fill="none" stroke-linecap="round" transform="translate(70 36) scale(1.4)">
    <path id="r" d="M17 39V5H11C-1 5-1 22 11 22H17L2 39M23 39V5H29C41 5 41 22 29 22H23L38 39" stroke="black" stroke-opacity=".24" stroke-width="4"/>
    <path d="M17 39V5H11C-1 5-1 22 11 22H17L2 39M23 39V5H29C41 5 41 22 29 22H23L38 39" stroke="white" stroke-opacity=".56" stroke-width="1.8"/>
    </g></pattern></defs><rect width="100%" height="100%" fill="url(#logo)"/></svg>`);
  const preview=await sharp(scaled.data).composite([{input:mark}]).webp({quality:72}).toBuffer();
  const thumb=await sharp(preview).resize(520,520,{fit:'inside',withoutEnlargement:true}).webp({quality:70}).toBuffer();
  await Promise.all([save('preview/'+key+'/'+photo,preview),save('thumb/'+key+'/'+photo,thumb)]);
  const entry={id:photo,parts:total,format:info.format,number:(event.sequence||0)+1};
  event.sequence=entry.number;
  event.photos.push(entry);
  event.cover ||= photo;
  await commit(event,etag);
  return entry;
}
