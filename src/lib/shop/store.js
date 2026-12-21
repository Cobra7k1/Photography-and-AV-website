// One private store. Local files live outside Vite's public and source trees.
import { getStore } from '@netlify/blobs';
import { getSecret } from 'astro:env/server';
import { createHash, randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import fs from 'node:fs';

const local = import.meta.env.DEV;
const folder = join(tmpdir(), 'reflections-events-' + createHash('sha256').update(process.cwd()).digest('hex').slice(0,16));
const blobs = () => getStore({name:'reflections-events',consistency:'strong'});
const filename = key => join(folder, encodeURIComponent(key));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

export async function read(key, binary=false) {
  if (!local) {
    const found = await blobs().getWithMetadata(key,{type:binary?'arrayBuffer':'json'});
    if (!found) return {};
    return {value:binary?Buffer.from(found.data):found.data, etag:found.etag};
  }
  try {
    const data=fs.readFileSync(filename(key));
    return {value:binary?data:JSON.parse(data.toString()),etag:digest(data)};
  } catch(err) {
    if(err.code==='ENOENT') return {};
    throw err;
  }
}

export async function save(key,value,etag) {
  const binary=Buffer.isBuffer(value);
  if (!local) {
    const options=etag?{onlyIfMatch:etag}:{onlyIfNew:true};
    const result=binary ? await blobs().set(key,new Uint8Array(value).buffer,options)
                        : await blobs().setJSON(key,value,options);
    return result.modified;
  }
  fs.mkdirSync(folder,{recursive:true,mode:0o700});
  const file=filename(key);
  const current=fs.existsSync(file)?digest(fs.readFileSync(file)):undefined;
  if (current!==etag) return false;
  const tmp=file+'.'+randomUUID();
  fs.writeFileSync(tmp,binary?value:JSON.stringify(value),{mode:0o600});
  fs.renameSync(tmp,file);
  return true;
}

export async function list(prefix) {
  const keys=local
    ? (fs.existsSync(folder)?fs.readdirSync(folder).map(decodeURIComponent).filter(k=>k.startsWith(prefix)&&!k.includes('.')):[])
    : (await blobs().list({prefix})).blobs.map(b=>b.key);
  const result=[];
  for(let i=0;i<keys.length;i+=10){
    const rows=await Promise.all(keys.slice(i,i+10).map(k=>read(k)));
    result.push(...rows.map(row=>row.value).filter(Boolean));
  }
  return result;
}

export function home() {
  const site= getSecret('SITE_URL') || getSecret('URL');
  return site ? new URL(site).origin : '';
}
