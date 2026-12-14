/* Service worker for the offline edition. VERSION changes on every build, so a new deploy re-caches.
   Pyodide (pyodide/*) is not hosted in the repo: it is fetched from the jsdelivr CDN at install and stored
   under the local pyodide/ URL, so the page and worker load it as if it were a local file. */
const VERSION="1e5dd34682a2";const CORE="academy-core-"+VERSION,RUNTIME="academy-runtime";
const FILES=["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "py-worker.js", "pyodide/pyodide-lock.json", "pyodide/pyodide.asm.js", "pyodide/pyodide.asm.wasm", "pyodide/pyodide.js", "pyodide/python_stdlib.zip"];const PY_CDN="https://cdn.jsdelivr.net/pyodide/v0.29.5/full/";
const isPy=p=>p.startsWith("pyodide/");
async function getOne(c,f){const local=new URL(f,self.registration.scope).href;
  const res=await fetch(isPy(f)?PY_CDN+f.slice(8):f,{cache:"reload",mode:isPy(f)?"cors":"same-origin"});
  if(!res.ok)throw new Error("fetch failed "+f);await c.put(local,res)}
self.addEventListener("install",e=>{e.waitUntil(caches.open(CORE).then(c=>Promise.all(FILES.map(f=>getOne(c,f)))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("academy-core-")&&k!==CORE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
  if(u.pathname.endsWith("/offline-files.json"))return;
  if(u.origin===location.origin){
    const rel=u.href.startsWith(self.registration.scope)?u.href.slice(self.registration.scope.length).split("?")[0]:"";
    e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>hit||(r.mode==="navigate"?caches.match(new URL("index.html",self.registration.scope).href):null))
      .then(hit=>hit||(isPy(rel)?fetch(PY_CDN+rel.slice(8),{mode:"cors"}):fetch(r))));return}
  if(/(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net)$/.test(u.hostname)){
    e.respondWith(caches.open(RUNTIME).then(c=>c.match(r).then(hit=>{const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==="opaque"))c.put(r,res.clone());return res}).catch(()=>hit);return hit||net})))}
});
