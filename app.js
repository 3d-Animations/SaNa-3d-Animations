// Live / Offline label, the Update button and automatic updates. Used by every page.
(()=>{
const base = new URL('./',document.currentScript.src);
const labels = [...document.querySelectorAll('.livev')], buttons = [...document.querySelectorAll('.upd')];
const ready = document.getElementById('ready');
const playing = !!document.getElementById('friends') || !!document.body.dataset.playing; // the game page: never restart it by itself
const canInstall = 'serviceWorker' in navigator && location.protocol.startsWith('http');
let online = navigator.onLine, percent = null, reg = null, applying = false, touched = false, note = '', timer;
let failed = false, checking = null, registering = null, watched = null;

function show(){
  labels.forEach(l=>{ l.textContent = (online?'Live':'Offline')+' V\u2011'+APP.version; l.classList.toggle('off',!online); });
  const waiting = !!(reg && reg.waiting && reg.active);
  buttons.forEach(b=>{
    const loading = percent!==null && percent<100 && !waiting;
    b.classList.toggle('loading',loading); b.classList.toggle('new',waiting);
    if(loading){ b.style.setProperty('--p',percent); b.querySelector('.ring').dataset.p = percent+'%'; }
    b.querySelector('.lbl').textContent = waiting ? 'New version: tap' : note || (failed ? 'Retry update' : b.dataset.label);
    b.setAttribute('aria-label',loading ? 'Getting the new version, '+percent+' percent' : b.querySelector('.lbl').textContent);
  });
  if(ready) ready.textContent = reg?.active ? '\u2714 Ready for offline play'
    : failed ? 'Offline setup interrupted. Tap Update to retry.'
    : percent!==null ? 'Saving for offline play\u2026 '+percent+'%' : 'Preparing offline play\u2026';
}
function say(text){ note = text; clearTimeout(timer); timer = setTimeout(()=>{ note = ''; show(); },2500); show(); }
function retry(){ percent = null; failed = true; note = ''; clearTimeout(timer); show(); }

function bounded(request){
  let deadline;
  return Promise.race([request,new Promise(resolve=>{ deadline = setTimeout(()=>resolve(false),12000); })])
    .finally(()=>clearTimeout(deadline));
}

// online only if the website really answers within 3 seconds
async function ping(){
  let ok = false;
  if(navigator.onLine){
    const stop = new AbortController(), late = setTimeout(()=>stop.abort(),3000);
    try{ ok = (await fetch(new URL('version.js?ping='+Date.now(),base),{cache:'no-store',signal:stop.signal})).ok; }catch(e){}
    clearTimeout(late);
  }
  const back = ok && !online; online = ok; show();
  if(back) (reg ? look() : register());
  return ok;
}
function look(){
  if(!reg || !online || reg.installing || reg.waiting) return Promise.resolve(true);
  if(!checking){
    checking = bounded(reg.update().then(()=>true,()=>false)).finally(()=>{ checking = null; });
  }
  return checking;
}
function apply(){ if(reg && reg.waiting){ applying = true; reg.waiting.postMessage('apply'); } }
function follow(worker){
  if(!worker || worker===watched) return;
  watched = worker; failed = false;
  const changed = ()=>{
    if(!['installed','activated','redundant'].includes(worker.state)) return;
    worker.removeEventListener('statechange',changed);
    if(watched===worker) watched = null;
    if(worker.state==='redundant'){ retry(); return; }
    percent = null; note = '';
    if(worker.state==='installed' && reg.active && !playing) apply();
    show();
  };
  worker.addEventListener('statechange',changed);
}
function register(){
  if(!canInstall) return Promise.resolve(false);
  if(!registering){
    const request = navigator.serviceWorker.register(new URL('sw.js',base),{updateViaCache:'none'}).then(r=>{
      if(reg!==r){ reg = r; r.addEventListener('updatefound',()=>follow(r.installing)); }
      follow(r.installing);
      if(r.waiting && r.active && (!playing || !touched)) apply();
      show(); navigator.serviceWorker.ready.then(show);
      return true;
    },()=>false);
    registering = bounded(request).finally(()=>{ registering = null; });
  }
  return registering;
}

buttons.forEach(b=>b.onclick = async ()=>{
  if(reg && reg.waiting){ apply(); return; }
  if(!canInstall){ location.reload(); return; }
  if(!await ping()){ say('No internet'); return; }
  if(reg?.installing) return;
  failed = false; note = 'Checking\u2026'; clearTimeout(timer); show();
  const existing = !!reg?.active;
  const ok = await (existing ? look() : register());
  if(!ok){ retry(); return; }
  if(failed) return;
  note = '';
  if(existing && !reg.installing && !reg.waiting) say('\u2714 Latest');
  else show();
});
addEventListener('pointerdown',()=>touched = true,true);
addEventListener('online',ping); addEventListener('offline',ping);
document.addEventListener('visibilitychange',()=>{ if(!document.hidden){ ping(); look(); } });
setInterval(ping,30000); setInterval(look,300000);
show(); ping();

if(canInstall){
  navigator.serviceWorker.addEventListener('message',e=>{
    if(!e.data?.version) return;
    if(e.data.failed){ retry(); return; }
    failed = false; percent = e.data.percent; show();
  });
  navigator.serviceWorker.addEventListener('controllerchange',()=>{ if(applying) location.reload(); });
  navigator.serviceWorker.startMessages();
  register().then(ok=>{ if(!ok) retry(); });
} else if(ready) ready.hidden = true;
})();
