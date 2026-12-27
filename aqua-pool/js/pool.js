// 3D Aqua Pool: touch the water and every swimmer comes; touch a swimmer and slide, and it follows
// (as do those the finger passes over); lift, and they dart away. Pinch a swimmer to change its size.
(()=>{
const T = THREE, PI = Math.PI, IW = 1344, IH = 756; // the pool picture: all places are measured on it
const renderer = new T.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
if(T.SRGBColorSpace && 'outputColorSpace' in renderer) renderer.outputColorSpace = T.SRGBColorSpace; else renderer.outputEncoding = T.sRGBEncoding;
document.body.prepend(renderer.domElement);
const scene = new T.Scene(), camera = new T.OrthographicCamera(-1,1,1,-1,1,3000);
camera.position.z = 1500;
scene.add(new T.HemisphereLight('#ffffff','#5f8f9a',0.85));
const sun = new T.DirectionalLight('#fff6df',0.55); sun.position.set(-0.4,0.7,1); scene.add(sun);

const water = new T.Mesh(new T.PlaneGeometry(IW,IH), new T.MeshBasicMaterial({color:'#4fb3bd'}));
water.position.z = -400; scene.add(water);
new T.TextureLoader().load('assets/pool.webp',t=>{ t.encoding = T.sRGBEncoding; water.material.map = t; water.material.color.set('#fff'); water.material.needsUpdate = true; });

// the screen shows the picture edge to edge; on an upright screen the pool is turned to fill it
let turn = 0, seen = {w:IW,h:IH};
function fit(){
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w,h);
  turn = h>w ? PI/2 : 0;
  const pw = turn?IH:IW, ph = turn?IW:IH, k = Math.max(w/pw,h/ph), vw = w/k, vh = h/k;
  camera.left = -vw/2; camera.right = vw/2; camera.top = vh/2; camera.bottom = -vh/2;
  camera.up.set(-Math.sin(turn),Math.cos(turn),0); camera.lookAt(0,0,0); camera.updateProjectionMatrix();
  seen = turn ? {w:vh,h:vw} : {w:vw,h:vh};
}
addEventListener('resize',fit); fit();
// where swimmers may go: inside the rocks, and on the screen
const room = ()=>({x:Math.min(IW/2-120,seen.w/2-45), y:Math.min(IH/2-85,seen.h/2-45)});
const inside = (x,y)=>{ const r = room(); return [Math.max(-r.x,Math.min(r.x,x)), Math.max(-r.y,Math.min(r.y,y))]; };
const somewhere = ()=>{ const r = room(); return [(Math.random()*2-1)*r.x, (Math.random()*2-1)*r.y]; };
// a place well away from where the finger was
const away = (x,y)=>[1,2,3,4].map(somewhere).sort((a,b)=>Math.hypot(b[0]-x,b[1]-y)-Math.hypot(a[0]-x,a[1]-y))[0];
const toPool = e=>{ const v = new T.Vector3(e.clientX/innerWidth*2-1, 1-e.clientY/innerHeight*2, 0).unproject(camera); return [v.x,v.y]; };

// soft shade under each swimmer, on the pool floor
const shade = document.createElement('canvas'); shade.width = shade.height = 64;
{ const g = shade.getContext('2d'), c = g.createRadialGradient(32,32,4,32,32,32); c.addColorStop(0,'rgba(10,50,60,.42)'); c.addColorStop(1,'rgba(10,50,60,0)'); g.fillStyle = c; g.fillRect(0,0,64,64); }
const shadeTex = new T.CanvasTexture(shade);

// starting places, as in the picture: [x, y, heading] in picture places
const START = {arowana:[490,230,-0.55],koi:[635,165,-1.1],redkoi:[760,215,-2.4],spotkoi:[590,575,0.85],goldfish:[445,355,-0.3],
  flowerhorn:[450,510,0.15],angelfish:[865,345,-2.7],angelfish2:[945,395,-2.7],tetra:[252,305,-0.3],tetra2:[265,352,0],
  snake:[805,278,-2.7],duck:[870,480,2.9],duckling1:[975,550,2.9],duckling2:[1048,520,2.9],turtle:[778,605,1.75],seahorse:[1100,350,PI]};
const all = makeSwimmers();
all.forEach((s,i)=>{
  const [x,y,h] = START[s.name];
  Object.assign(s,{x:x-IW/2, y:IH/2-y, h, v:0, size:1, rest:1+Math.random()*3, dart:0, finger:null, layer:-150+i*19});
  [s.x,s.y] = inside(s.x,s.y); s.to = [s.x,s.y];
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
try{ soundOn = localStorage.getItem('aquaSound')!=='off'; }catch(e){}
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
const hello = s=>{ if(s.floats){ const p = s===duckMum?1:2.2; tone(320*p,210*p,0.16,0.09,'sawtooth'); tone(330*p,200*p,0.16,0.09,'sawtooth',0.2); }
  else if(s.name==='snake') tone(1800,900,0.3,0.05,'sawtooth'); else bloop(); };
const soundButton = document.getElementById('sound');
const soundShow = ()=>{ soundButton.setAttribute('aria-pressed',soundOn); soundButton.innerHTML = soundOn?'&#128266;':'&#128263;'; };
soundButton.onclick = ()=>{ soundOn = !soundOn; try{ localStorage.setItem('aquaSound',soundOn?'on':'off'); }catch(e){} soundShow(); bloop(); };
soundShow();
const fullButton = document.getElementById('full'), root = document.documentElement;
if(!root.requestFullscreen) fullButton.hidden = true;
fullButton.onclick = ()=>{ (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen()).catch(()=>{}); };
const hint = document.getElementById('hint'); let hintTimer = setTimeout(()=>hint.classList.add('gone'),9000);

// fingers. kind 'water': everyone comes. kind 'lead': the touched swimmers follow. kind 'pinch': resizing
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
function join(finger,s){
  if(s.finger) return;
  s.finger = finger; finger.list.push(s); s.dart = 0; hello(s); ripple(s.x,s.y,0.7);
}
const canvas = renderer.domElement;
canvas.addEventListener('pointerdown',e=>{
  e.preventDefault(); canvas.setPointerCapture?.(e.pointerId);
  clearTimeout(hintTimer); hint.classList.add('gone');
  const [x,y] = toPool(e), s = touched(x,y);
  if(s && s.finger && s.finger.kind==='lead'){ // a second finger on a held swimmer: pinch
    const a = s.finger;
    fingers.set(e.pointerId,{kind:'pinch',x,y,s,other:a,start:Math.max(30,Math.hypot(x-a.x,y-a.y)),size:s.size});
    return;
  }
  const f = {kind:s?'lead':'water',x,y,list:[],path:[[x,y]],born:performance.now()};
  fingers.set(e.pointerId,f);
  if(s) join(f,s); else { ripple(x,y,1.6); bloop(); }
});
canvas.addEventListener('pointermove',e=>{
  const f = fingers.get(e.pointerId); if(!f) return;
  const [x,y] = toPool(e);
  if(f.kind==='pinch'){ f.x = x; f.y = y;
    f.s.size = Math.max(0.6,Math.min(1.9,f.size*Math.hypot(x-f.other.x,y-f.other.y)/f.start)); return; }
  // slide: look all along the way, so a quick finger misses no one
  const steps = Math.ceil(Math.hypot(x-f.x,y-f.y)/25);
  if(f.kind==='lead') for(let i=1;i<=steps;i++){ const s = touched(f.x+(x-f.x)*i/steps, f.y+(y-f.y)*i/steps); if(s) join(f,s); }
  f.x = x; f.y = y;
  const last = f.path[0];
  if(Math.hypot(x-last[0],y-last[1])>8){ f.path.unshift([x,y]); if(f.path.length>260) f.path.pop(); if(Math.random()<0.25) ripple(x,y,0.6); }
});
function lift(e){
  const f = fingers.get(e.pointerId); if(!f) return;
  fingers.delete(e.pointerId);
  if(f.kind==='pinch') return;
  const scatter = f.kind==='lead' ? f.list : (waterFinger() ? [] : all.filter(s=>!s.finger));
  scatter.forEach(s=>{ s.finger = null; s.to = away(f.x,f.y); s.dart = 1.4; s.rest = 2+Math.random()*3; });
  for(const [id,p] of fingers) if(p.kind==='pinch' && p.other===f) fingers.delete(id);
  if(scatter.length){ ripple(f.x,f.y,1.3); splash(); }
}
addEventListener('pointerup',lift); addEventListener('pointercancel',lift);
addEventListener('blur',()=>{ [...fingers.keys()].forEach(id=>lift({pointerId:id})); });
canvas.addEventListener('contextmenu',e=>e.preventDefault());
const waterFinger = ()=>[...fingers.values()].filter(f=>f.kind==='water').pop();

// the point a given distance back along the finger's trail
function behind(f,far){
  let [x,y] = [f.x,f.y];
  for(const p of f.path){ const d = Math.hypot(p[0]-x,p[1]-y); if(d>=far) return [x+(p[0]-x)*far/d, y+(p[1]-y)*far/d]; far -= d; x = p[0]; y = p[1]; }
  return [x,y];
}
function move(s,i,dt,gather,crowd){
  let goal = s.to, fast = 70, look = null;
  if(s.finger){
    const f = s.finger; let far = 0;
    for(const o of f.list){ if(o===s) break; far += o.len*o.size*0.55+25; }
    if(far){ goal = behind(f,far); if(Math.hypot(goal[0]-f.x,goal[1]-f.y)<far*0.5) goal = [f.x-Math.cos(s.h)*far*0.6,f.y-Math.sin(s.h)*far*0.6]; }
    else goal = [f.x,f.y];
    fast = 520; look = [f.x,f.y];
  } else if(gather){ // a ring of places round the finger, so everyone can be seen
    const k = crowd.indexOf(s), a = k*2.4, r = 70+Math.sqrt(k)*58;
    goal = inside(gather.x+Math.cos(a)*r*1.15, gather.y+Math.sin(a)*r*0.9);
    fast = 330; look = [gather.x,gather.y]; s.dart = 0; s.rest = 1;
  } else if(s.dart>0){ s.dart -= dt; fast = 420; }
  else if(s.rest<=0){ if(s.name.startsWith('duckling') && !duckMum.finger && Math.random()<0.8){
      const n = s.name.endsWith('1')?1:2; goal = s.to = inside(duckMum.x-Math.cos(duckMum.h)*95*n, duckMum.y-Math.sin(duckMum.h)*95*n); s.rest = 1.2; }
    else { s.to = somewhere(); s.rest = 4+Math.random()*7; goal = s.to; } }
  s.rest -= dt;
  const dx = goal[0]-s.x, dy = goal[1]-s.y, far = Math.hypot(dx,dy);
  const want = Math.min(fast*s.speed, far*2.6); s.v += (want-s.v)*Math.min(1,dt*(s.finger||gather||s.dart>0?7:2));
  let face = null;
  if(far>12) face = Math.atan2(dy,dx); else if(look) face = Math.atan2(look[1]-s.y,look[0]-s.x);
  if(face!==null){ const d = Math.atan2(Math.sin(face-s.h),Math.cos(face-s.h)), most = dt*(s.finger||gather?7:s.dart>0?8:2.2);
    s.h += Math.max(-most,Math.min(most,d)); }
  if(far>3){ const step = Math.min(far,s.v*dt); s.x += dx/far*step; s.y += dy/far*step; }
}

let last = performance.now(), idle = 0;
function update(dt){
  const gather = waterFinger(), crowd = gather ? all.filter(s=>!s.finger) : null;
  all.forEach((s,i)=>{
    move(s,i,dt,s.finger?null:gather,crowd);
    const swim = Math.min(1,s.v/260), z = s.floats ? 120+i : s.layer;
    if(s.world) s.place(s.x,s.y,s.h,s.size,dt,swim,z);
    else {
      s.animate(dt,swim);
      s.obj.position.set(s.x,s.y,z); s.obj.scale.setScalar(s.size);
      if(s.upright){ const left = Math.cos(s.h-turn)<0; s.obj.rotation.set(0,0,turn); s.obj.scale.x = left?-s.size:s.size; }
      else s.obj.rotation.set(-s.tilt*Math.cos(s.h-turn), 0, s.h); // lean, so the back is up on the screen
    }
    const off = s.floats ? 34 : 55;
    s.shade.position.set(s.x-off*0.45+Math.sin(turn)*off*0.5, s.y-off, -390+i*0.1);
    s.shade.scale.set(s.len*s.size*(s.world?0.6:1.05), Math.max(s.len*0.34,s.wide*2)*s.size, 1); s.shade.rotation.z = s.upright?0:s.h;
  });
  // hint rings in the middle of the pool while no one is touching
  idle -= dt; if(idle<=0 && !fingers.size){ ripple(0,0,1); idle = 2.2; }
  for(let i=rings.length-1;i>=0;i--){ const r = rings[i]; r.age += dt;
    const k = r.age/1.4; r.m.scale.setScalar(12+k*110*r.big); r.m.material.opacity = 0.7*(1-k);
    if(k>=1){ scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); rings.splice(i,1); } }
}
function frame(now){
  update(Math.min(0.05,(now-last)/1000)); last = now;
  renderer.render(scene,camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.pool = {all,fingers,update,toScreen:s=>{ const v = new T.Vector3(s.x,s.y,0).project(camera); return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]; }};
})();
