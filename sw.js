/* Opens the app from the phone's own copy, so it works with no signal.
   build.sh writes the version into V. A new version is fetched and kept beside the old one. The old one stays in use until
   the person taps Update on the job list, so an update can't change the app part-way through a job. */
const V='boundary-2.4 (ce68738)',F=['./','index.html','manifest.webmanifest','icon.png'],META='bs-meta',P='/__now';
const now=async()=>{const r=await(await caches.open(META)).match(P);return r?r.text():null};
const use=async v=>(await caches.open(META)).put(P,new Response(v));
addEventListener('install',e=>e.waitUntil((async()=>{
  const got=await Promise.all(F.map(async f=>{const r=await fetch(new Request(f,{cache:'reload'}));if(!r.ok)throw new Error(f+' is missing');return{f,type:r.headers.get('Content-Type'),body:await r.arrayBuffer()}}));     // straight from the server, never an old saved copy
  // For a few minutes after a release a host can send this file with the old page. Refuse that, before anything is stored: the version in use
  // stays as it is, and the phone tries again the next time the app opens.
  for(const g of got.slice(0,2))if(!new TextDecoder().decode(g.body).includes('self.VER="'+V.slice(9)+'"'))throw new Error('The page is another version');
  const had=await caches.has(V),c=await caches.open(V);
  try{for(const g of got)await c.put(g.f,new Response(g.body,{headers:{'Content-Type':g.type||''}}))}catch(e){if(!had)await caches.delete(V);throw e}
  const n=await now();if(!n||!(await caches.has(n)))await use(V);
  await skipWaiting()})()));
addEventListener('activate',e=>e.waitUntil((async()=>{const n=await now();for(const k of await caches.keys())if(k.startsWith('boundary-')&&k!==V&&k!==n)await caches.delete(k);await clients.claim()})()));
addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith((async()=>{
  for(const v of[await now(),V])if(v&&await caches.has(v)){const r=await(await caches.open(v)).match(e.request,{ignoreSearch:true});if(r)return r}
  return fetch(e.request)})())});
addEventListener('message',e=>e.waitUntil((async()=>{const p=e.ports[0],q=e.data&&e.data.q;
  if(q==='which')p.postMessage({now:await now(),next:(await caches.has(V))?V:null});
  if(q==='switch'){if(await caches.has(V))await use(V);p.postMessage({now:await now()})}})()));
