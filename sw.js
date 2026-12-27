const V="bgi-v19",FILES=["./","index.html","web.js","extra.js","team.js","notion.js","google.svg","welcome.js","pro.js","clientes.js","config.js","supabase.js","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png"];
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)))});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("bgi-")&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
// Rede primeiro, para as actualizações chegarem; sem internet usa a cópia guardada.
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
e.respondWith(fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(V).then(x=>x.put(r,c))}return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match("index.html"))))});
self.addEventListener("push",e=>{const d=e.data?e.data.json():{};e.waitUntil(self.registration.showNotification(d.title||"BGI Serviços",{body:d.body||"",icon:"icon-192.png"}))});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(clients.matchAll({type:"window"}).then(c=>c[0]?c[0].focus():clients.openWindow("./")))});
