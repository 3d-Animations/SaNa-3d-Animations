// Live / Offline label, the Update button and automatic updates. Used by every page.
(()=>{
const base = new URL('./',document.currentScript.src);
const labels = [...document.querySelectorAll('.livev')], buttons = [...document.querySelectorAll('.upd')];
const ready = document.getElementById('ready');
const playing = !!document.getElementById('friends') || !!document.body.dataset.playing; // the game page: never restart it by itself
let online = navigator.onLine, percent = null, reg = null, applying = false, touched = false, note = '', timer;

function show(){
  labels.forEach(l=>{ l.textContent = (online?'Live':'Offline')+' V\u2011'+APP.version; l.classList.toggle('off',!online); });
  const waiting = !!(reg && reg.waiting && reg.active);
  buttons.forEach(b=>{
    const loading = percent!==null && percent<100 && !waiting && !!(reg && reg.active);
    b.classList.toggle('loading',loading); b.classList.toggle('new',waiting);
    if(loading){ b.style.setProperty('--p',percent); b.querySelector('.ring').dataset.p = percent+'%'; }
    b.querySelector('.lbl').textContent = waiting ? 'New version: tap' : note || b.dataset.label;
    b.setAttribute('aria-label',loading ? 'Getting the new version, '+percent+' percent' : b.querySelector('.lbl').textContent);
  });
  if(ready && reg) ready.textContent = reg.active ? '\u2714 Ready for offline play'
    : percent!==null ? 'Saving for offline play\u2026 '+percent+'%' : 'Preparing offline play\u2026';
}
function say(text){ note = text; clearTimeout(timer); timer = setTimeout(()=>{ note = ''; show(); },2500); show(); }

// online only if the website really answers within 3 seconds
async function ping(){
  let ok = false;
  if(navigator.onLine){
    const stop = new AbortController(), late = setTimeout(()=>stop.abort(),3000);
    try{ ok = (await fetch(new URL('version.js?ping='+Date.now(),base),{cache:'no-store',signal:stop.signal})).ok; }catch(e){}
    clearTimeout(late);
  }
  const back = ok && !online; online = ok; show();
  if(back) look();
}
function look(){ if(reg && online) return reg.update().catch(()=>{}); }
function apply(){ if(reg && reg.waiting){ applying = true; reg.waiting.postMessage('apply'); } }
function follow(worker){
  if(!worker) return;
  worker.addEventListener('statechange',()=>{
    if(worker.state==='installed' || worker.state==='activated' || worker.state==='redundant') percent = null;
    if(worker.state==='installed' && reg.active && !playing) apply(); // welcome page: update straight away
    show();
  });
}

buttons.forEach(b=>b.onclick = async ()=>{
  if(reg && reg.waiting){ apply(); return; }
  if(!reg){ location.reload(); return; }
  await ping();
  if(!online){ say('No internet'); return; }
  say('Checking\u2026'); await look();
  if(!reg.installing && !reg.waiting) say('\u2714 Latest');
});
addEventListener('pointerdown',()=>touched = true,true);
addEventListener('online',ping); addEventListener('offline',ping);
document.addEventListener('visibilitychange',()=>{ if(!document.hidden){ ping(); look(); } });
setInterval(ping,30000); setInterval(look,300000);
show(); ping();

if('serviceWorker' in navigator && location.protocol.startsWith('http')){
  navigator.serviceWorker.addEventListener('message',e=>{ if(e.data.version){ percent = e.data.percent; show(); } });
  navigator.serviceWorker.addEventListener('controllerchange',()=>{ if(applying) location.reload(); });
  navigator.serviceWorker.startMessages();
  navigator.serviceWorker.register(new URL('sw.js',base),{updateViaCache:'none'}).then(r=>{
    reg = r;
    r.addEventListener('updatefound',()=>follow(r.installing));
    follow(r.installing);
    if(r.waiting && r.active && (!playing || !touched)) apply(); // just opened: start the new version
    show();
    navigator.serviceWorker.ready.then(show);
  }).catch(()=>{ if(ready) ready.hidden = true; });
} else if(ready) ready.hidden = true;
})();
