// keeps a copy so the installed book also opens without internet
const CACHE = 'sana-book-3', FILES = ["./", "index.html", "manifest.webmanifest", "assets/cover-robot.jpg", "assets/icon-180.png", "assets/icon-192.png", "assets/icon-512.png", "giant-robot/assets/background.png", "giant-robot/assets/icon-180.png", "giant-robot/assets/icon-192.png", "giant-robot/assets/icon-512.png", "giant-robot/css/style.css", "giant-robot/js/install.js", "giant-robot/js/robot.js", "giant-robot/js/three.min.js", "giant-robot/index.html", "assets/space-sky.jpg", "assets/puppy.png", "giant-robot/assets/meadow.webp", "giant-robot/js/friends-data.js", "giant-robot/assets/friends/cat-body.webp", "giant-robot/assets/friends/cat-thumb.webp", "giant-robot/assets/friends/robot-thumb.webp", "giant-robot/assets/friends/tan-armL.webp", "giant-robot/assets/friends/tan-armR.webp", "giant-robot/assets/friends/tan-body.webp", "giant-robot/assets/friends/tan-head.webp", "giant-robot/assets/friends/tan-legL.webp", "giant-robot/assets/friends/tan-legR.webp", "giant-robot/assets/friends/tan-thumb.webp", "giant-robot/assets/friends/tiger-body.webp", "giant-robot/assets/friends/tiger-thumb.webp", "giant-robot/assets/friends/tin-armL.webp", "giant-robot/assets/friends/tin-armR.webp", "giant-robot/assets/friends/tin-body.webp", "giant-robot/assets/friends/tin-head.webp", "giant-robot/assets/friends/tin-legL.webp", "giant-robot/assets/friends/tin-legR.webp", "giant-robot/assets/friends/tin-thumb.webp"];
self.addEventListener('install',e=>{ self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))); });
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  e.respondWith(fetch(e.request).then(r=>{
    if(r.ok){ const copy = r.clone(); caches.open(CACHE).then(c=>c.put(e.request,copy)); }
    return r;
  }).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
