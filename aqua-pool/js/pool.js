// 3D Aqua Pool: everyone moves on their own. Touch one and drag: only that one follows the finger.
// Touch plain water: all the others dash to the shore. Touch again: they gather at the finger. And so on,
// turn by turn. After a little wait they go back to their own ways.
// Pinch a friend to change its size.
(()=>{
const T = THREE, PI = Math.PI, IW = 1344, IH = 756; // the pool picture: all places are measured on it
const renderer = new T.WebGLRenderer({antialias:true, alpha:true}); // clear, so another background can show through
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
if(T.SRGBColorSpace && 'outputColorSpace' in renderer) renderer.outputColorSpace = T.SRGBColorSpace; else renderer.outputEncoding = T.sRGBEncoding;
document.body.prepend(renderer.domElement);
const scene = new T.Scene(), camera = new T.OrthographicCamera(-1,1,1,-1,1,3000);
camera.position.z = 1500;
scene.add(new T.HemisphereLight('#ffffff','#5f8f9a',0.66));
const sun = new T.DirectionalLight('#fff6df',0.5); sun.position.set(-0.4,0.7,1); scene.add(sun);
// real shadows on the pool floor for the finely made friends
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
const high = new T.DirectionalLight('#fff6df',0.14); high.position.set(160,320,1000); high.castShadow = true; scene.add(high);
Object.assign(high.shadow.camera,{left:-800,right:800,top:800,bottom:-800,near:100,far:2000});
high.shadow.mapSize.setScalar(Math.min(screen.width,screen.height)<700?1024:2048); high.shadow.radius = 4;
const floor = new T.Mesh(new T.PlaneGeometry(1700,1700),new T.ShadowMaterial({color:'#06323a',opacity:0.34,depthWrite:false}));
floor.position.z = -260; floor.receiveShadow = true; scene.add(floor);

const water = new T.Mesh(new T.PlaneGeometry(IW,IH), new T.MeshBasicMaterial({color:'#4fb3bd'}));
water.position.z = -400; scene.add(water);
new T.TextureLoader().load('assets/pool.webp',t=>{ t.encoding = T.sRGBEncoding; water.material.map = t; water.material.color.set('#fff'); water.material.needsUpdate = true; });

// the screen shows the picture edge to edge; on an upright screen the pool is turned to fill it
let turn = 0, seen = {w:IW,h:IH};
const bar = document.getElementById('top');
function fit(){
  const top = document.body.classList.contains('full') ? 0 : bar.offsetHeight, w = innerWidth, h = Math.max(100,innerHeight-top);
  renderer.setSize(w,h);
  const c = renderer.domElement; c.style.top = top+'px';
  document.getElementById('scene').style.top = top+'px';
  turn = h>w ? PI/2 : 0;
  const pw = turn?IH:IW, ph = turn?IW:IH, k = Math.max(w/pw,h/ph), vw = w/k, vh = h/k;
  camera.left = -vw/2; camera.right = vw/2; camera.top = vh/2; camera.bottom = -vh/2;
  camera.up.set(-Math.sin(turn),Math.cos(turn),0); camera.lookAt(0,0,0); camera.updateProjectionMatrix();
  seen = turn ? {w:vh,h:vw} : {w:vw,h:vh};
}
addEventListener('resize',fit); fit(); new ResizeObserver(fit).observe(bar);
// where swimmers may go: inside the rocks, and on the screen
const room = ()=>({x:Math.min(IW/2-120,seen.w/2-45), y:Math.min(IH/2-85,seen.h/2-45)});
const inside = (x,y)=>{ const r = room(); return [Math.max(-r.x,Math.min(r.x,x)), Math.max(-r.y,Math.min(r.y,y))]; };
const somewhere = ()=>{ const r = room(); return [(Math.random()*2-1)*r.x, (Math.random()*2-1)*r.y]; };
// a place well away from where the finger was
const away = (x,y)=>[1,2,3,4].map(somewhere).sort((a,b)=>Math.hypot(b[0]-x,b[1]-y)-Math.hypot(a[0]-x,a[1]-y))[0];
// the shore: right out at the rocks, but still on the screen
const shore = ()=>({x:Math.min(IW/2-55,seen.w/2-32), y:Math.min(IH/2-50,seen.h/2-32)});
const onShore = (x,y)=>{ const r = shore(); return [Math.max(-r.x,Math.min(r.x,x)), Math.max(-r.y,Math.min(r.y,y))]; };
// straight away from a touched place until the shore is reached
function outFrom(x,y,s){
  let dx = s.x-x, dy = s.y-y; if(!dx && !dy) dx = 1;
  const r = shore(), k = Math.min(dx ? (Math.sign(dx)*r.x-s.x)/dx : 1e9, dy ? (Math.sign(dy)*r.y-s.y)/dy : 1e9);
  return onShore(s.x+dx*Math.max(0,k), s.y+dy*Math.max(0,k));
}
const box = ()=>renderer.domElement.getBoundingClientRect();
const toPool = e=>{ const r = box(), v = new T.Vector3((e.clientX-r.left)/r.width*2-1, 1-(e.clientY-r.top)/r.height*2, 0).unproject(camera); return [v.x,v.y]; };
const toScreen = s=>{ const r = box(), v = new T.Vector3(s.x,s.y,0).project(camera); return [r.left+(v.x+1)/2*r.width, r.top+(1-v.y)/2*r.height]; };

// soft shade under each swimmer, on the pool floor
const shade = document.createElement('canvas'); shade.width = shade.height = 64;
{ const g = shade.getContext('2d'), c = g.createRadialGradient(32,32,4,32,32,32); c.addColorStop(0,'rgba(10,50,60,.42)'); c.addColorStop(1,'rgba(10,50,60,0)'); g.fillStyle = c; g.fillRect(0,0,64,64); }
const shadeTex = new T.CanvasTexture(shade);

// starting places, as in the picture: [x, y, heading] in picture places
const START = {arowana:[490,230,-0.55],koi:[635,165,-1.1],redkoi:[760,215,-2.4],spotkoi:[590,575,0.85],goldfish:[445,355,-0.3],
  flowerhorn:[450,510,0.15],angelfish:[865,345,-2.7],angelfish2:[945,395,-2.7],tetra:[252,305,-0.3],tetra2:[265,352,0],
  snake:[805,278,-2.7],frog:[190,166,-0.6],frog2:[1262,678,2.4],snail:[274,456,0.2],snail2:[96,683,0.3],
  starfish:[775,82,1.6],redstar:[1235,354,1.9],goldstar:[620,689,1.3],duck:[870,480,2.9],duckling1:[975,550,2.9],duckling2:[1048,520,2.9],turtle:[778,605,1.75],seahorse:[1100,350,PI]};
const all = makeSwimmers();
all.forEach((s,i)=>{
  const [x,y,h] = START[s.name];
  Object.assign(s,{x:x-IW/2, y:IH/2-y, h, v:0, size:1, rest:1+Math.random()*3, dart:0, finger:null, flee:null, hop:0, roll:0, spin3:0, layer:s.kind==='star'?-330+i*8:s.kind==='snail'?-250+i*8:-150+i*12});
  [s.x,s.y] = onShore(s.x,s.y); s.to = [s.x,s.y];
  scene.add(s.obj);
  s.shade = new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:shadeTex,transparent:true,depthWrite:false}));
  s.shade.position.z = -390; scene.add(s.shade);
  if(!s.world) s.obj.rotation.order = 'ZXY';
});
const duckMum = all.find(s=>s.name==='duck');

// rings on the water
const rings = [];
function ripple(x,y,big=1){
  const m = new T.Mesh(new T.RingGeometry(0.9,1,48),new T.MeshBasicMaterial({color:'#eafeff',transparent:true,depthWrite:false}));
  m.position.set(x,y,250); scene.add(m); rings.push({m,age:0,big});
}

// sounds, made here so nothing has to be downloaded
let audio = null, soundOn = true;
let musicOn = true, pace = 1, demoing = false;
try{ soundOn = localStorage.getItem('aquaSound')!=='off'; musicOn = localStorage.getItem('aquaMusic')!=='off'; }catch(e){}
// a slow little pond tune of our own
const TUNE = [392,0,523,587,659,0,587,523,440,0,523,587,523,0,392,0];
let nextNote = 0, noteNo = 0;
function note(freq,at,long,loud){
  const o = audio.createOscillator(), g = audio.createGain(); o.type = 'sine'; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001,at); g.gain.exponentialRampToValueAtTime(loud,at+0.05); g.gain.exponentialRampToValueAtTime(0.0001,at+long);
  o.connect(g).connect(audio.destination); o.start(at); o.stop(at+long+0.05);
}
function music(){
  if(!musicOn || document.hidden || !audio) return;
  if(nextNote<audio.currentTime) nextNote = audio.currentTime+0.05;
  while(nextNote<audio.currentTime+0.6){ const f = TUNE[noteNo%TUNE.length];
    if(f) note(f,nextNote,0.7,0.035); if(noteNo%4===0) note([131,110,87,98][(noteNo/4)%4],nextNote,1.9,0.045);
    nextNote += 0.45; noteNo++; }
}
addEventListener('pointerdown',()=>{ // a browser only allows sound after a touch
  try{ if(!audio) audio = new (window.AudioContext||window.webkitAudioContext)(); if(audio.state==='suspended') audio.resume(); }catch(e){}
},true);
setInterval(music,250);
function tone(from,to,time,vol=0.12,type='sine',wait=0){
  if(!soundOn) return;
  try{
    audio = audio || new (window.AudioContext||window.webkitAudioContext)(); if(audio.state==='suspended') audio.resume();
    const at = audio.currentTime+wait, o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.setValueAtTime(from,at); o.frequency.exponentialRampToValueAtTime(to,at+time);
    g.gain.setValueAtTime(vol,at); g.gain.exponentialRampToValueAtTime(0.001,at+time);
    o.connect(g).connect(audio.destination); o.start(at); o.stop(at+time);
  }catch(e){}
}
const bloop = ()=>tone(280,760,0.18);
const splash = ()=>{ tone(700,180,0.25,0.08,'triangle'); tone(500,900,0.12,0.05,'sine',0.08); };
const hello = s=>{ if(s.kind==='frog'){ tone(190,120,0.12,0.12,'square'); tone(230,130,0.16,0.12,'square',0.17); }
  else if(s.floats){ const p = s===duckMum?1:2.2; tone(320*p,210*p,0.16,0.09,'sawtooth'); tone(330*p,200*p,0.16,0.09,'sawtooth',0.2); }
  else if(s.name==='snake') tone(1800,900,0.3,0.05,'sawtooth'); else bloop(); };
// Guard rings: with the Ring tab on, a tap puts a friend in a ring of its own. It stays there, nobody
// else may come in, and sliding on it turns it any way round. Tap it again to let it go
let ringOn = false;
const Z = new T.Vector3(0,0,1), axis = new T.Vector3(), turnBy = new T.Quaternion(), pivot = new T.Vector3();
const ringSize = s=>Math.min(Math.max(62,(s.upright?Math.max(s.wide,s.len/2):s.len/2)*s.size*1.08+10), Math.min(shore().x,shore().y)*0.62);
const fits = (r,x,y)=>{ const mx = Math.max(0,seen.w/2-r*1.05-4), my = Math.max(0,seen.h/2-r*1.05-4);
  return [Math.max(-mx,Math.min(mx,x)), Math.max(-my,Math.min(my,y))]; };
function ringAt(s,x,y){ [s.guard.x,s.guard.y] = fits(s.guard.r,x,y); } // the whole ring stays on the screen
// the nearest place where a new ring touches no other ring; on a full pool, the one that overlaps least
function freePlace(r,x,y){
  let best = null, least = Infinity;
  for(let far=0;far<=900;far+=30) for(let k=0;k<(far?24:1);k++){
    const [px,py] = fits(r,x+Math.cos(k*PI/12)*far,y+Math.sin(k*PI/12)*far);
    let over = 0; for(const o of all) if(o.guard) over += Math.max(0,r*1.04+o.guard.r*1.04+4-Math.hypot(px-o.guard.x,py-o.guard.y));
    if(!over) return [px,py];
    if(over<least){ least = over; best = [px,py]; }
  }
  return best;
}
function addRing(s){
  const [x,y] = s.world && s.mid() || [s.x,s.y], r = ringSize(s), m = new T.Group();
  const paint = (g,color,opacity)=>m.add(new T.Mesh(g,new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false})));
  paint(new T.CircleGeometry(1,64),'#ffe27a',0.14); paint(new T.RingGeometry(0.93,1,64),'#ffc928',0.95); paint(new T.RingGeometry(1,1.04,64),'#ffffff',0.9);
  scene.add(m);
  const [px,py] = freePlace(r,x,y);
  s.guard = {x:px,y:py,r,m,q:new T.Quaternion(),to:new T.Quaternion()}; ringAt(s,px,py);
  if(s.world){ s.keepX = s.x+s.guard.x-x; s.keepY = s.y+s.guard.y-y; }
  s.finger = null; s.flee = null; s.dart = 0; s.hop = 0; s.v = 0; s.roll = 0; s.spin3 = 0; s.turning = false;
  ripple(s.guard.x,s.guard.y,1.2);
}
function dropRing(s){
  if(!s.guard) return;
  scene.remove(s.guard.m); s.guard.m.children.forEach(c=>{ c.geometry.dispose(); c.material.dispose(); });
  if(s.world){ s.obj.quaternion.identity(); s.obj.position.set(0,0,0); }
  s.guard = null; s.to = somewhere(); s.rest = 3+Math.random()*4;
}
function ringUnder(x,y){ let best = null, near = 1;
  for(const s of all){ if(!s.guard) continue; const k = Math.hypot(x-s.guard.x,y-s.guard.y)/s.guard.r; if(k<near){ near = k; best = s; } }
  return best; }
// keeps a point outside every ring, stepping a little round it so that nobody gets stuck
function keepOut(p,pad,skip){
  for(let pass=0;pass<4;pass++) for(const o of all){ const g = o.guard; if(!g || o===skip) continue;
    let dx = p.x-g.x, dy = p.y-g.y, d = Math.hypot(dx,dy); const want = g.r+pad;
    if(d>=want) continue;
    if(d<1){ dx = 1; dy = 0; d = 1; }
    p.x = g.x+dx/d*want; p.y = g.y+dy/d*want;
  }
}
// sliding on a ringed friend: near the middle it rolls like a ball, near the edge it goes round like a wheel
function twist(f,x,y){
  const g = f.s.guard;
  if(f.wheel){ let a = Math.atan2(y-g.y,x-g.x)-Math.atan2(f.y-g.y,f.x-g.x); a = Math.atan2(Math.sin(a),Math.cos(a));
    turnBy.setFromAxisAngle(Z,a); }
  else { const dx = x-f.x, dy = y-f.y, d = Math.hypot(dx,dy); if(d<0.01) return;
    turnBy.setFromAxisAngle(axis.set(-dy/d,dx/d,0),d/55); }
  const next = turnBy.multiply(g.to);
  if(g.q.angleTo(next)<2.6) g.to.copy(next); // the finger may not run too far ahead of a slow turn
}
function holdRing(s,dt){
  const g = s.guard; g.r = ringSize(s); ringAt(s,g.x,g.y); g.m.position.set(g.x,g.y,0); g.m.scale.set(g.r,g.r,1);
  const k = Math.min(1,dt*6);
  if(!s.world){ s.x += (g.x-s.x)*k; s.y += (g.y-s.y)*k; }
  else { s.x += (s.keepX-s.x)*k; s.y += (s.keepY-s.y)*k; }
  g.q.rotateTowards(g.to,dt*TURNRATE*pace*2.5);
}
// a tap is a short touch that hardly moves
const isTap = f=>f.far<14 && (f.end??performance.now())-f.at<600; // by the touch's own clock, so a slow device still sees a tap
// fingers. kind 'lead': one friend follows it. kind 'pinch': resizing. kind 'water': a splash
const fingers = new Map();
function touched(x,y){ // the swimmer under this place, the topmost first
  for(let i=all.length-1;i>=0;i--){ const s = all[i];
    if(s.hit){ if(s.hit(x,y)<s.wide*s.size) return s; continue; }
    const c = s.upright?1:Math.cos(s.h), n = s.upright?0:Math.sin(s.h), dx = x-s.x, dy = y-s.y;
    const along = dx*c+dy*n, side = -dx*n+dy*c;
    const half = (s.upright?s.wide:s.len/2)*s.size, wide = (s.upright?s.len/2:s.wide)*s.size;
    if(Math.pow(along/(half+14),2)+Math.pow(side/(wide+14),2)<1) return s;
  }
  return null;
}
let gatherNext = false; // the first touch on water sends them away, the next calls them, turn by turn
// a ring of places round the finger, so everyone can be seen
function gather(f){
  all.filter(o=>!o.finger && !o.guard).forEach((o,k)=>{
    const a = k*2.4, r = 60+Math.sqrt(k)*55;
    o.flee = {to:inside(f.x+Math.cos(a)*r*1.15, f.y+Math.sin(a)*r*0.9), at:[f.x,f.y], finger:f, time:0, stay:3+Math.random()*1.5}; o.hop = 0;
  });
}
const canvas = renderer.domElement;
function press(id,x,y){
  const held = ringUnder(x,y);
  if(held){
    const a = [...fingers.values()].find(p=>p.kind==='ring' && p.s===held);
    if(a){ a.pinched = true; fingers.set(id,{kind:'pinch',x,y,s:held,other:a,start:Math.max(30,Math.hypot(x-a.x,y-a.y)),size:held.size}); return; }
    fingers.set(id,{kind:'ring',x,y,x0:x,y0:y,far:0,at:performance.now(),s:held,wheel:Math.hypot(x-held.guard.x,y-held.guard.y)>held.guard.r*0.66});
    ripple(x,y,0.5); return;
  }
  const s = touched(x,y);
  if(s && s.finger){ // a second finger on a held friend: pinch
    const a = s.finger;
    fingers.set(id,{kind:'pinch',x,y,s,other:a,start:Math.max(30,Math.hypot(x-a.x,y-a.y)),size:s.size});
    return;
  }
  const f = {kind:s?'lead':'water',x,y,x0:x,y0:y,far:0,at:performance.now(),s};
  fingers.set(id,f);
  if(s){ s.finger = f; s.flee = null; s.dart = 0; s.hop = 0; hello(s); ripple(s.x,s.y,0.7); return; }
  ripple(x,y,1.6); ripple(x,y,2.6);
  f.gather = gatherNext; gatherNext = !gatherNext;
  if(f.gather){ bloop(); gather(f); return; }
  splash();
  all.forEach(o=>{ if(!o.finger && !o.guard){ o.flee = {to:outFrom(x,y,o), time:0, stay:1+Math.random()*1.2}; o.hop = 0; } });
}
function slide(id,x,y){
  const f = fingers.get(id); if(!f) return;
  if(f.kind!=='pinch') f.far = Math.max(f.far,Math.hypot(x-f.x0,y-f.y0));
  if(f.kind==='ring' && !f.pinched && f.s.guard) twist(f,x,y);
  if(f.kind==='pinch') f.s.size = Math.max(0.6,Math.min(1.9,f.size*Math.hypot(x-f.other.x,y-f.other.y)/f.start));
  else if(f.kind==='lead' && Math.hypot(x-f.x,y-f.y)>12 && Math.random()<0.2) ripple(x,y,0.6);
  f.x = x; f.y = y;
  if(f.kind==='water' && f.gather) gather(f); // while the finger stays down, they follow it
}
function release(id){
  const f = fingers.get(id); if(!f) return;
  fingers.delete(id); f.up = true;
  if(f.kind==='ring'){
    for(const [id,p] of fingers) if(p.kind==='pinch' && p.other===f) fingers.delete(id);
    if(ringOn && !f.pinched && isTap(f)){ dropRing(f.s); bloop(); }
    return;
  }
  if(f.kind!=='lead') return;
  if(ringOn && isTap(f) && ![...fingers.values()].some(p=>p.kind==='pinch' && p.other===f)){ addRing(f.s); bloop(); return; }
  const s = f.s; s.finger = null; s.to = away(f.x,f.y); s.dart = 1.4; s.rest = 2+Math.random()*3;
  for(const [id,p] of fingers) if(p.kind==='pinch' && p.other===f) fingers.delete(id);
  ripple(f.x,f.y,1.3); bloop();
}
canvas.addEventListener('pointerdown',e=>{ e.preventDefault(); canvas.setPointerCapture?.(e.pointerId); press(e.pointerId,...toPool(e)); const f = fingers.get(e.pointerId); if(f) f.at = e.timeStamp; });
canvas.addEventListener('pointermove',e=>{ if(fingers.has(e.pointerId)) slide(e.pointerId,...toPool(e)); });
const lift = e=>{ const f = fingers.get(e.pointerId); if(f) f.end = e.timeStamp; release(e.pointerId); };
addEventListener('pointerup',lift); addEventListener('pointercancel',lift);
addEventListener('blur',()=>{ [...fingers.keys()].forEach(id=>lift({pointerId:id})); });
canvas.addEventListener('contextmenu',e=>e.preventDefault());

// frogs sit, then hop; everyone else glides
function hopAbout(s,dt){
  if(!s.hop){ s.rest -= dt; if(s.rest>0){ s.v = 0; return; }
    const a = Math.random()*PI*2, far = 80+Math.random()*110;
    s.from = [s.x,s.y]; s.to = onShore(s.x+Math.cos(a)*far, s.y+Math.sin(a)*far);
    s.h = Math.atan2(s.to[1]-s.y,s.to[0]-s.x); s.hop = 0.001; }
  s.hop += dt/0.55;
  const k = Math.min(1,s.hop); s.x = s.from[0]+(s.to[0]-s.from[0])*k; s.y = s.from[1]+(s.to[1]-s.from[1])*k;
  if(s.hop>=1){ s.hop = 0; s.rest = 1+Math.random()*3; ripple(s.x,s.y,0.5); }
}
function move(s,dt){
  let goal = s.to, fast = 70*s.speed, look = null;
  if(s.finger){ goal = [s.finger.x,s.finger.y]; fast = 620; look = goal; }
  else if(s.flee){ // to the shore or to the finger, a little wait there, then back to its own ways
    goal = s.flee.to; fast = 430; s.flee.time += dt; look = s.flee.at || null;
    const held = s.flee.finger && !s.flee.finger.up; // waits as long as the child holds
    if(!held && (Math.hypot(goal[0]-s.x,goal[1]-s.y)<14 || s.flee.time>3)){ s.flee.stay -= dt;
      if(s.flee.stay<=0){ s.flee = null; s.to = somewhere(); s.rest = 4+Math.random()*5; } }
  } else if(s.dart>0){ s.dart -= dt; fast = Math.max(110,420*s.speed); }
  else if(s.kind==='frog'){ hopAbout(s,dt); return; }
  else if(s.rest<=0){ if(s.name.startsWith('duckling') && !duckMum.finger && Math.random()<0.8){
      const n = s.name.endsWith('1')?1:2; goal = s.to = inside(duckMum.x-Math.cos(duckMum.h)*95*n, duckMum.y-Math.sin(duckMum.h)*95*n); s.rest = 1.2; }
    else { s.to = somewhere(); s.rest = s.kind ? 9+Math.random()*14 : 4+Math.random()*7; goal = s.to; } }
  s.rest -= dt;
  const busy = s.finger || s.flee || s.dart>0;
  const dx = goal[0]-s.x, dy = goal[1]-s.y, far = Math.hypot(dx,dy);
  const want = Math.min(fast, far*(s.finger?6:2.6)); s.v += (want-s.v)*Math.min(1,dt*(busy?7:2));
  let face = null;
  if(far>12) face = Math.atan2(dy,dx); else if(look && far>4) face = Math.atan2(look[1]-s.y,look[0]-s.x);
  if(face!==null){ const d = Math.atan2(Math.sin(face-s.h),Math.cos(face-s.h)), most = dt*(busy?8:2.2);
    s.h += Math.max(-most,Math.min(most,d)); }
  if(far>3){ const step = Math.min(far,s.v*dt); s.x += dx/far*step; s.y += dy/far*step; }
}

// friends nudge each other gently apart, so each one can be seen. A held friend is left alone
const room2 = s=>(s.world?34:Math.min(78,s.len*0.34))*s.size;
function apart(dt){
  const free = all.filter(s=>!s.finger && !s.hop && !s.guard), k = Math.min(1,dt*2.2)*0.5;
  for(let i=0;i<free.length;i++) for(let j=i+1;j<free.length;j++){ const a = free[i], b = free[j];
    let dx = b.x-a.x, dy = b.y-a.y, d = Math.hypot(dx,dy); const want = room2(a)+room2(b);
    if(d>=want) continue;
    if(d<1){ dx = Math.cos(i+j); dy = Math.sin(i+j); d = 1; }
    const push = (want-d)*k/d; [a.x,a.y] = onShore(a.x-dx*push,a.y-dy*push); [b.x,b.y] = onShore(b.x+dx*push,b.y+dy*push);
  }
}
let last = performance.now(), idle = 0;
// a held friend turns over to show itself: first rolling (back, side, tummy, side), then spinning
// round (front, side, tail), and so on. Always at an even rate, set by the Speed tab. Let go and it rights itself
const TURN = PI*2, TURNRATE = 1.15; // radians a second at Medium: once round in about five and a half
function turning(s,dt){
  if(s.finger){
    if(!s.turning){ s.turning = true; s.turned = s.roll; }
    s.turned += dt*TURNRATE*pace;
    const k = s.turned%TURN, spinning = Math.floor(s.turned/TURN)%2===1;
    s.roll = spinning ? 0 : k; s.spin3 = spinning ? k : 0;
  } else { s.turning = false;
    const home = a=>{ if(!a) return 0; const d = a>PI ? TURN-a : -a, most = dt*TURNRATE*pace*2.5; return Math.abs(d)<=most ? 0 : (a+Math.sign(d)*most+TURN)%TURN; };
    s.roll = home(s.roll); s.spin3 = home(s.spin3); }
}
const along = new T.Vector3(), upward = new T.Vector3(), q = new T.Quaternion();
function show3d(s){
  const g = s.guard, turned = g && Math.abs(g.q.w)<0.999;
  if(s.obj.userData.wake) s.obj.userData.wake.forEach(m=>m.visible = !s.roll && !s.spin3 && !turned);
  upward.set(-Math.sin(turn),Math.cos(turn),0); // up the screen
  if(s.upright) along.set(Math.cos(turn),Math.sin(turn),0); else along.set(Math.cos(s.h),Math.sin(s.h),0);
  if(s.roll) s.obj.quaternion.premultiply(q.setFromAxisAngle(along,s.roll));
  if(s.spin3) s.obj.quaternion.premultiply(q.setFromAxisAngle(upward,s.spin3));
  if(g) s.obj.quaternion.premultiply(g.q);
}
function update(dt){
  apart(dt*pace); // first, so that nothing pushes anyone into a ring afterwards
  all.forEach((s,i)=>{
    const d = dt*pace; // the Speed tab slows or quickens everything, held friends too
    if(s.guard) holdRing(s,dt); else { move(s,d); turning(s,dt); }
    // nobody else may cross into a ring
    s.avoid = s.guard ? null : p=>keepOut(p,26,s);
    if(!s.guard && !s.world){ const bx = s.x, by = s.y; keepOut(s,room2(s),s);
      if(s.x!==bx || s.y!==by){ const [gx,gy] = s.to; const side = (s.x-bx)*(gy-by)-(s.y-by)*(gx-bx)>0 ? -1 : 1, n = Math.hypot(s.x-bx,s.y-by)||1, step = 70*s.speed*d;
        s.x -= (s.y-by)/n*step*side; s.y += (s.x-bx)/n*step*side; keepOut(s,room2(s),s); } }
    else if(!s.guard) keepOut(s,40,s);
    // a friend that is turning over is lifted above the others, so it is seen whole
    const swim = s.guard ? 0.04 : Math.min(1,s.v/260), z = s.guard ? 260+i : s.finger||s.roll||s.spin3 ? 220 : s.floats ? 120+i : s.layer;
    if(s.world){ s.place(s.x,s.y,s.h,s.size,d,swim,z,s.roll||s.spin3);
      if(s.guard){ const [mx,my] = s.mid(); pivot.set(mx,my,z).applyQuaternion(s.guard.q); // turned about its own middle
        s.obj.quaternion.copy(s.guard.q); s.obj.position.set(s.guard.x-pivot.x,s.guard.y-pivot.y,z-pivot.z);
        s.keepX += s.guard.x-mx; s.keepY += s.guard.y-my; } }
    else {
      s.obj.position.set(s.x,s.y,s.hop?200:z); s.obj.scale.setScalar(s.size*(s.hop?1+0.45*Math.sin(Math.min(1,s.hop)*PI):1));
      s.animate(d,swim,s);
      if(s.kind==='star'){ s.spin = (s.spin??s.h)+(s.guard?0:d*(0.08+swim*1.5)); s.obj.rotation.set(0,0,s.spin); }
      else if(s.upright){ const left = Math.cos(s.h-turn)<0; s.obj.rotation.set(0,0,turn); s.obj.scale.x = left?-s.size:s.size; }
      else s.obj.rotation.set(-s.tilt*Math.cos(s.h-turn), 0, s.h); // lean, so the back is up on the screen
      show3d(s);
    }
    if(s.real) s.shade.visible = false;
    const off = s.floats ? 34 : 55;
    s.shade.position.set(s.x-off*0.45+Math.sin(turn)*off*0.5, s.y-off, -390+i*0.1);
    s.shade.scale.set(s.len*s.size*(s.world?0.6:1.05), Math.max(s.len*0.34,s.wide*2)*s.size, 1); s.shade.rotation.z = s.upright?0:s.h;
  });
  // hint rings in the middle of the pool while no one is touching
  idle -= dt; if(idle<=0 && !fingers.size){ ripple(0,0,1); idle = 2.2; }
  for(let i=rings.length-1;i>=0;i--){ const r = rings[i]; r.age += dt*Math.min(1,pace);
    const k = r.age/1.4; r.m.scale.setScalar(12+k*110*r.big); r.m.material.opacity = 0.7*(1-k);
    if(k>=1){ scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); rings.splice(i,1); } }
}
function frame(now){
  update(Math.min(0.05,(now-last)/1000)); last = now;
  renderer.render(scene,camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// New: everyone back to the starting places
function restart(){
  fingers.clear(); gatherNext = false; all.forEach(dropRing);
  all.forEach(s=>{ const [x,y,h] = START[s.name]; Object.assign(s,{x:x-IW/2, y:IH/2-y, h, v:0, size:1, rest:1+Math.random()*3, dart:0, finger:null, flee:null, hop:0, roll:0, spin3:0, turning:false});
    [s.x,s.y] = onShore(s.x,s.y); s.to = [s.x,s.y]; });
}
window.pool = {showPond:on=>{ water.visible = on; },all,fingers,update,touched,toPool,toScreen,press,slide,release,restart,fit,bloop,addRing,dropRing,
  get ringOn(){ return ringOn; }, set ringOn(v){ ringOn = v; if(!v){ fingers.clear(); all.forEach(s=>{ s.finger = null; dropRing(s); }); } },
  get gatherNext(){ return gatherNext; }, set gatherNext(v){ gatherNext = v; },
  get pace(){ return pace; }, set pace(v){ pace = v; },
  get soundOn(){ return soundOn; }, set soundOn(v){ soundOn = v; try{ localStorage.setItem('aquaSound',v?'on':'off'); }catch(e){} },
  get musicOn(){ return musicOn; }, set musicOn(v){ musicOn = v; try{ localStorage.setItem('aquaMusic',v?'on':'off'); }catch(e){} }};
})();
