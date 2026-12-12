const C='arboles-v2',T='arboles-mapa',P='arboles-fotos';
const SHELL=['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>![C,T,P].includes(x)).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
async function trim(c,max){const k=await c.keys();if(k.length>max)for(const x of k.slice(0,k.length-max))c.delete(x)}
// Mosaicos del mapa y fotos: se guardan al verlos y se usan sin internet
async function cacheFirst(name,max,req){
  const c=await caches.open(name),hit=await c.match(req.url);
  if(hit)return hit;
  try{
    const res=await fetch(new Request(req.url,{mode:'cors'}));
    if(res.ok){c.put(req.url,res.clone());trim(c,max)}
    return res;
  }catch(e){
    try{return await fetch(req)}catch(e2){return Response.error()}
  }
}
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin){
    e.respondWith(
      fetch(r).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res})
      .catch(()=>caches.match(r).then(m=>m||caches.match('./index.html')))
    );
  }else if(/arcgisonline\.com$|tile\.openstreetmap\.org$/.test(u.host)){
    e.respondWith(cacheFirst(T,700,r));
  }else if(/\.supabase\.co$/.test(u.host)&&u.pathname.includes('/storage/v1/object/public/')&&/\.(jpe?g|png|webp)$/i.test(u.pathname)){
    e.respondWith(cacheFirst(P,250,r));
  }
});
