import {post} from './shop-api.js';
import {totalCents} from '../lib/shop/pricing.js';
const es=document.documentElement.lang==='es';
const $=s=>document.querySelector(s);
const money=n=>'$'+(n/100).toFixed(2);
const album=$('#album');
const root=es?'/es/events':'/events';
const hash=new URLSearchParams(location.hash.slice(1));
let token=hash.get('download');

$('#unlock')?.addEventListener('submit',async e=>{
  e.preventDefault();
  const code=new FormData(e.currentTarget).get('code');
  try{
    const result=await post('unlock',{code});
    location.assign(root+'?event='+result.event);
  }catch{
    $('#code-status').textContent=es?'Verifica el código o consulta con el fotógrafo.':'Check the code or contact the photographer.';
  }
});
function filter(){
  let count=0;
  for(const link of document.querySelectorAll('.event')){
    link.hidden=!link.dataset.search.toLowerCase().includes($('#query').value.trim().toLowerCase()) ||
      (!!$('#when').value && link.dataset.date!==$('#when').value);
    if(!link.hidden) count++;
  }
  $('#empty').hidden=count>0;
}
$('#query')?.addEventListener('input',filter);
$('#when')?.addEventListener('input',filter);

async function download(button,p){
  const label=button.textContent;
  button.disabled=true;
  try{
    const chunks=[];
    for(let i=0;i<Number(p.parts);i++){
      button.textContent=(i+1)+' / '+p.parts;
      chunks.push(await post('download',{token,event:album?.dataset.id,photo:p.id||p.photo,part:i},true));
    }
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob(chunks,{type:'image/'+p.format}));
    a.download='Reflections-'+p.number+'.'+p.format;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    button.textContent=label;
  }catch{button.textContent=es?'Reintentar':'Retry'}
  finally{button.disabled=false}
}

async function delivery(){
  $('#browse').hidden=true;
  $('#delivery').hidden=false;
  const note=$('#delivery-note');
  try{
    if(hash.has('checkout')){
      token=(await post('receipt',{session:hash.get('checkout')})).token;
      history.replaceState(null,'',root+'#download='+token);
    }
    const order=await post('order',{token});
    note.textContent=order.name+' · '+(es?'Descarga antes de ':'Download before ')+new Date(order.expires).toLocaleString();
    for(const p of order.photos){
      const button=document.createElement('button');
      button.textContent=(es?'Descargar foto #':'Download photo #')+p.number;
      button.onclick=()=>download(button,p);
      $('#files').append(button);
    }
    try{localStorage.removeItem('reflections-cart-'+order.event)}catch{}
  }catch{
    note.textContent=es?'No pudimos verificar el pedido. Revisa tu correo o escríbeme antes de volver a pagar.':'Could not verify the order. Check your email or text me before paying again.';
  }
}
if(token||hash.has('checkout')) delivery();

if(album){
  const event=album.dataset.id;
  const price=Number(album.dataset.price);
  const cards=Array.from(album.querySelectorAll('[data-photo]'));
  const byId=new Map(cards.map(c=>[c.dataset.photo,c]));
  const storageKey=name=>'reflections-'+name+'-'+event;
  function restore(name){
    try{return new Set(JSON.parse(localStorage.getItem(storageKey(name))||'[]').filter(id=>byId.has(id)))}
    catch{return new Set()}
  }
  const cart=restore('cart'), likes=restore('likes');
  const zoom=$('#zoom'),basket=$('#basket');
  let onlyLikes=false,current;
  function toggle(set,id){
    if(set.has(id)) set.delete(id); else set.add(id);
    try{localStorage.setItem(storageKey(set===cart?'cart':'likes'),JSON.stringify([...set]))}catch{}
    update();
  }
  function action(c){
    if(!price) return es?'Descargar':'Download';
    if(cart.has(c.dataset.photo)) return es?'✓ Quitar':'✓ Remove';
    return es?'+ Agregar':'+ Add';
  }
  const total=()=>totalCents(price,cart.size,album.dataset.bundles==='true');
  function update(){
    for(const card of cards){
      const id=card.dataset.photo;
      card.hidden=onlyLikes&&!likes.has(id);
      const heart=card.querySelector('.heart');
      heart.textContent=likes.has(id)?'♥':'♡';
      heart.setAttribute('aria-pressed',String(likes.has(id)));
      if(price)card.querySelector('.pick').textContent=action(card);
    }
    $('#no-favorites').hidden=!onlyLikes||likes.size>0;
    if(current)$('#zoom-action').textContent=action(current);
    if(price)$('#cart').textContent=(es?'Carrito':'Cart')+' ('+cart.size+') · '+money(total());
  }
  function show(c){
    current=c;
    const img=zoom.querySelector('img');
    const preview=new URL(c.querySelector('img').src);
    preview.searchParams.delete('thumb');
    img.src=preview.href;
    img.alt=c.querySelector('img').alt;
    zoom.querySelector('b').textContent='#'+c.dataset.number;
    $('#zoom-action').textContent=action(c);
    if(!zoom.open)zoom.showModal();
  }
  function move(step){
    const visible=cards.filter(c=>!c.hidden);
    show(visible[(visible.indexOf(current)+step+visible.length)%visible.length]);
  }
  $('#prev').onclick=()=>move(-1);
  $('#next').onclick=()=>move(1);
  zoom.onkeydown=e=>{
    if(e.key==='ArrowRight') move(1);
    if(e.key==='ArrowLeft') move(-1);
  };
  $('#zoom-action').onclick=()=>price?toggle(cart,current.dataset.photo):download($('#zoom-action'),current.dataset);
  for(const c of cards){
    c.querySelector('.heart').onclick=()=>toggle(likes,c.dataset.photo);
    c.querySelector('.enlarge').onclick=()=>show(c);
    c.querySelector('.row button:last-child').onclick=e=>price?toggle(cart,c.dataset.photo):download(e.currentTarget,c.dataset);
  }
  $('#favorites').onclick=e=>{
    onlyLikes=!onlyLikes;
    e.currentTarget.setAttribute('aria-pressed',String(onlyLikes));
    update();
  };
  function review(){
    const lines=$('#lines');
    lines.replaceChildren();
    for(const key of cart){
      const card=byId.get(key);
      const button=document.createElement('button');
      button.append(card.querySelector('img').cloneNode(), '#'+card.dataset.number+(es?' · Quitar ×':' · Remove ×'));
      button.onclick=()=>{toggle(cart,key);review()};
      lines.append(button);
    }
    $('#pay').hidden=!cart.size;
    $('#sum').textContent=cart.size?'Total · '+money(total())+' USD':(es?'Elige fotos con el botón Agregar.':'Choose photos using the Add button.');
    if(!basket.open)basket.showModal();
  }
  $('#cart')?.addEventListener('click',review);
  $('#pay').onclick=async e=>{
    const button=e.currentTarget;
    button.disabled=true;
    try{
      const {url}=await post('checkout',{event,photos:[...cart],expected:total(),es});
      location.assign(url);
    }catch{
      $('#payment-error').textContent=es?'No se pudo iniciar el pago. Actualiza la página.':'Checkout unavailable. Please refresh the page.';
      button.disabled=false;
    }
  };
  for(const b of document.querySelectorAll('dialog .close')) b.onclick=()=>b.closest('dialog').close();
  update();
}
