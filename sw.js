/* Works offline. When you change any file, raise the version number. */
const V='two-planets-6',FILES=['./','index.html','style.css','data.js','icons.js','store.js','app.js','manifest.webmanifest','font-head.woff2','font-body.woff2','icon-192.png','icon-512.png','planner/index.html','planner/models.js','planner/store.js','planner/app.js','planner/three.min.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('two-planets-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request))))});
