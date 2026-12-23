// Guarda la app en el móvil para que funcione sin internet. Con conexión, busca siempre la versión nueva.
const V='entreno-1',F=['./','index.html','styles.css','data.js','app.js','figura3d.js','modelo.js','manifest.json','icons/icon-180.png','icons/icon-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.open(V).then(async c=>{const red=fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok)c.put(e.request,r.clone());return r});
    const g=await c.match(e.request,{ignoreSearch:true});if(!g)return red;
    return Promise.race([red.catch(()=>g),new Promise(ok=>setTimeout(ok,2500,g))])}))});
