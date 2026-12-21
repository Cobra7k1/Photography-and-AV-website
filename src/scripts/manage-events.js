import {post} from './shop-api.js';
import {totalCents} from '../lib/shop/pricing.js';
const $=s=>document.querySelector(s);
const form=$('#settings');
const event=form.dataset.id;
const input=$('#upload');
let busy=false;
function displayRates(){
  const price=Math.round(Number(form.elements.price.value)*100);
  $('#rates').textContent=[3,5,10].map(n=>n+' fotos por $'+(totalCents(price,n,true)/100).toFixed(2)).join(' · ');
}
displayRates();
form.elements.price.oninput=displayRates;
$('#logout').onclick=async()=>{
  const res=await fetch('/api/calendar-session',{method:'DELETE',headers:{'Content-Type':'application/json'}});
  if(res.ok)location.replace('/es/calendario');
};
async function settings(cover){
  if(busy||!form.reportValidity())return;
  const data=new FormData(form);
  const price=Math.round(Number(data.get('price'))*100);
  const privateEvent=data.get('privacy')==='private';
  const status=$('#save-status');
  if((!privateEvent && !price)||(price>0&&price<50)){
    status.textContent='Las galerías gratuitas deben ser privadas. El mínimo para vender es $0.50.';
    return;
  }
  if(data.has('published')&&!privateEvent&&!confirm('Las fotos estarán visibles para cualquier visitante. ¿Tienes autorización para publicarlas?'))return;
  busy=true;
  try{
    const e=await post('edit',{id:event,name:data.get('name'),place:data.get('place'),date:data.get('date'),
      expires:data.get('expires'),private:privateEvent,published:data.has('published'),bundles:data.has('bundles'),
      rotate:data.has('rotate'),price,cover});
    location.assign('/admin-eventos?id='+e.id);
  }catch{
    status.textContent='No se pudo guardar. Revisa los datos y tu sesión.';
    status.scrollIntoView();
  }finally{busy=false}
}
form.onsubmit=e=>{e.preventDefault();settings()};
if(event){
  $('#copy').onclick=async e=>{
    const button=e.currentTarget;
    try{await navigator.clipboard.writeText(button.dataset.url);button.textContent='Copiado'}
    catch{button.textContent='Copia el enlace de arriba'}
  };
  for(const item of document.querySelectorAll('#admin-photos article')){
    const photo=item.dataset.id;
    item.querySelector('.cover').onclick=()=>settings(photo);
    item.querySelector('.hide').onclick=async()=>{
      if(busy||!confirm('¿Retirar esta foto? Se conservarán el original y los pedidos ya pagados.'))return;
      try{await post('hide',{event,photo});location.reload()}
      catch{alert('No se pudo retirar. Revisa tu sesión.')}
    };
  }
  const chunkSize=3*1024*1024;
  async function sendPhoto(file){
    if(!file.size||file.size>chunkSize*10||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('formato o tamaño');
    const photo=crypto.randomUUID().replaceAll('-','');
    const total=Math.ceil(file.size/chunkSize);
    for(let part=0;part<total;part++){
      const res=await fetch('/api/shop/upload?'+new URLSearchParams({event,photo,total,part}),{
        method:'POST',headers:{'Content-Type':'application/octet-stream'},body:file.slice(part*chunkSize,(part+1)*chunkSize)
      });
      if(!res.ok)throw Error(String(res.status));
    }
  }
  async function upload(files){
    if(busy||!files.length)return;
    if(dirty&&!confirm('La página se actualizará al terminar y perderás los ajustes sin guardar. ¿Continuar?'))return;
    busy=true;
    form.querySelector('fieldset').disabled=true;
    const status=$('#upload-status'), progress=$('#progress'), errors=$('#failures');
    errors.replaceChildren();
    input.disabled=true;
    progress.hidden=false;
    progress.max=files.length;
    progress.value=0;
    let done=0;
    for(const file of files){
      status.textContent='Subiendo '+(progress.value+1)+' de '+files.length+' · '+file.name;
      try{await sendPhoto(file);done++}
      catch(error){
        const li=document.createElement('li');
        li.textContent=file.name+' · '+(error.message==='403'?'Sesión vencida':'Error '+error.message);
        errors.append(li);
        if(error.message==='403')break;
      }
      progress.value++;
    }
    input.disabled=false;
    form.querySelector('fieldset').disabled=false;
    input.value='';
    busy=false;
    if(done===files.length)location.reload();
    else{
      status.textContent=done+' de '+files.length+' subidas. ';
      const reload=document.createElement('a');
      reload.href=location.href;
      reload.textContent='Actualizar la galería ↗';
      status.append(reload);
    }
  }
  let dirty=false;
  form.oninput=()=>dirty=true;
  input.onchange=()=>upload(Array.from(input.files));
  $('#drop').ondragover=e=>e.preventDefault();
  $('#drop').ondrop=e=>{e.preventDefault();upload(Array.from(e.dataTransfer.files))};
  window.addEventListener('beforeunload',e=>{if(busy){e.preventDefault();e.returnValue=true}});
}
