// keeps a copy so the installed book also opens without internet
const CACHE = 'sana-book-1', FILES = ["./", "index.html", "manifest.webmanifest", "assets/cover-robot.jpg", "assets/icon-180.png", "assets/icon-192.png", "assets/icon-512.png", "giant-robot/assets/background.png", "giant-robot/assets/icon-180.png", "giant-robot/assets/icon-192.png", "giant-robot/assets/icon-512.png", "giant-robot/css/style.css", "giant-robot/js/install.js", "giant-robot/js/robot.js", "giant-robot/js/three.min.js", "giant-robot/index.html"];
self.addEventListener('install',e=>{ self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))); });
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  e.respondWith(fetch(e.request).then(r=>{
    if(r.ok){ const copy = r.clone(); caches.open(CACHE).then(c=>c.put(e.request,copy)); }
    return r;
  }).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
