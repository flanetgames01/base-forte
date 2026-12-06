import {catalog} from './catalog.js';

const release='base-forte-v2.1';
const shell=['./','./index.html','./style.css','./app.js','./model.js','./catalog.js',
 './manifest.webmanifest','./media/icon-192.png','./media/icon-512.png','./media/hero.webp'];
const media=catalog.flatMap(exercise=>['female','male'].flatMap(model=>['webp','mp4'].map(ext=>
 `./media/${exercise.id}-${model}.${ext}`)));
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(release).then(cache=>cache.addAll([...shell,...media])));
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith('base-forte-')&&key!==release).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});
async function ranged(response, range){
 const match=/^bytes=(\d*)-(\d*)$/.exec(range);
 const data=await response.arrayBuffer();
 const size=data.byteLength;
 const start=match?.[1]?Number(match[1]):Math.max(0,size-Number(match?.[2]||0));
 const end=match?.[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1;
 if(!match||start>=size||end<start)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${size}`}});
 return new Response(data.slice(start,end+1),{status:206,headers:{
  'Content-Type':response.headers.get('Content-Type')||'video/mp4',
  'Accept-Ranges':'bytes','Content-Range':`bytes ${start}-${end}/${size}`,
  'Content-Length':String(end-start+1)
 }});
}
self.addEventListener('fetch',event=>{
 const request=event.request;
 const url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==location.origin||!url.href.startsWith(self.registration.scope))return;
 event.respondWith((async()=>{
  const cache=await caches.open(release);
  if(request.mode==='navigate'){
   try{return await fetch(request)}catch{return cache.match('./index.html')}
  }
  const cached=await cache.match(request.url);
  if(!cached)return fetch(request);
  const range=request.headers.get('Range');
  return range?ranged(cached,range):cached;
 })());
});
