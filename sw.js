// Caches the app's own files so it opens offline. It never sees or sends your entries.
const C="media-log-v107";
const FILES=["./","index.html","app.css","app.js","manifest.webmanifest","st-icon-180.png","st-icon-192.png","st-icon-512.png","fonts/inter.woff2","fonts/oswald.woff2"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET"||u.origin!==location.origin)return;
  // Always ask the server for the latest copy (skipping the phone's 10-minute web cache);
  // fall back to the saved copy only when offline.
  e.respondWith(fetch(u.href,{cache:"no-cache",credentials:"same-origin"}).then(r=>{
    if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}
    // The app has moved or the site is down: keep running from the saved copy
    // and tell the page, so entries can still be exported.
    if(r.status===404)return caches.match(e.request,{ignoreSearch:true}).then(c=>{
      if(!c)return r;
      if(e.request.mode==="navigate")caches.open(C).then(k=>k.put("moved",new Response("1")));
      return c;
    });
    return r;
  }).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match("./"))));
});
