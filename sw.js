// Keeps the whole book on the device. version.js says which files belong to this version;
// only new or changed files are downloaded, the rest stay in the cache.
importScripts('version.js');
const STORE = 'sana-files', root = new URL('./',self.location).href;
const wanted = new Map(APP.files.map(([path,hash,size])=>[path,{url:root+path+'?h='+hash, size}]));
wanted.set('version.js',{url:root+'version.js?h='+APP.version, size:1});

async function tell(percent,failed=false){
  (await clients.matchAll({includeUncontrolled:true,type:'window'})).forEach(c=>c.postMessage({percent,failed,version:APP.version}));
}
async function save(cache,item){
  const stop = new AbortController(), timer = setTimeout(()=>stop.abort(),30000);
  try{
    const answer = await fetch(item.url,{cache:'reload',signal:stop.signal});
    if(!answer.ok) throw new Error('Could not download '+item.url);
    await cache.put(item.url,answer);
  }finally{ clearTimeout(timer); }
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache = await caches.open(STORE), need = [];
  for(const item of wanted.values()) if(!await cache.match(item.url)) need.push(item);
  const total = need.reduce((n,i)=>n+i.size,0); let done = 0;
  await tell(0);
  for(const item of need){ // one at a time: kinder to a weak connection
    await save(cache,item);
    done += item.size; await tell(Math.round(done/total*100));
  }
  await tell(100);
})().catch(async error=>{
  await tell(null,true);
  throw error; // The active worker and its cached files remain available.
})));
self.addEventListener('message',e=>{ if(e.data==='apply') self.skipWaiting(); });
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const cache = await caches.open(STORE), keep = new Set([...wanted.values()].map(i=>i.url));
  for(const request of await cache.keys()) if(!keep.has(request.url)) await cache.delete(request);
  for(const name of await caches.keys()) if(name.startsWith('sana-book-')) await caches.delete(name);
  await clients.claim();
})()));
// saved copy first: quick, and the same with no internet or weak internet
self.addEventListener('fetch',e=>{
  const url = new URL(e.request.url);
  if(e.request.method!=='GET' || !url.href.startsWith(root) || url.searchParams.has('ping')) return;
  let path = url.pathname.slice(new URL(root).pathname.length);
  if(!path || path.endsWith('/')) path += 'index.html';
  const item = wanted.get(decodeURIComponent(path));
  if(item) e.respondWith(caches.open(STORE).then(c=>c.match(item.url)).then(saved=>saved || fetch(e.request)));
});
