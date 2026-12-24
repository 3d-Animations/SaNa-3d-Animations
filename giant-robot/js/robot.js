const renderer = new THREE.WebGLRenderer({antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled = true;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50,1,0.1,200);

scene.add(new THREE.HemisphereLight(0xffffff,0x7a9a60,0.85));
const sun = new THREE.DirectionalLight(0xfff2d0,0.8);
sun.position.set(6,14,9); sun.castShadow = true;
Object.assign(sun.shadow.camera,{left:-10,right:10,top:14,bottom:-4});
scene.add(sun);

const mat = c => new THREE.MeshStandardMaterial({color:c,metalness:0.25,roughness:0.35});
const body = mat(0xc81418), steel = mat(0xb9c4d6), dark = mat(0xffffff);
const glow = new THREE.MeshBasicMaterial({color:0x5cffe4});

function part(parent,geo,m,x,y,z){
  const p = new THREE.Mesh(geo,m);
  p.position.set(x,y,z); p.castShadow = true; parent.add(p); return p;
}
const box = (w,h,d)=>new THREE.BoxGeometry(w,h,d);
const ball = r=>new THREE.SphereGeometry(r,24,16);

const robot = new THREE.Group(); scene.add(robot);
// Robot traced from the picture: positions are image pixels (150 px = 1 unit)
const X = px=>(px-511)/150, Y = py=>(1530-py)/150, S = v=>v/150;
const white = new THREE.MeshBasicMaterial({color:0xffffff});
const black = mat(0x10131c), pink = mat(0xf0687a);
function at(g,geo,m,px,py,z=0){ // g = group, placed using picture pixels
  const o = g.userData.o || [511,1530];
  return part(g,geo,m,S(px-o[0]),S(o[1]-py),S(z));
}
function oval(g,m,px,py,z,rx,ry,rz){
  const p = at(g,ball(1),m,px,py,z); p.scale.set(S(rx),S(ry),S(rz)); return p;
}
function rod(g,m,x1,y1,x2,y2,r1,r2=r1,z=0){
  const dx=x2-x1, dy=y1-y2;
  const p = at(g,new THREE.CylinderGeometry(S(r1),S(r2),S(Math.hypot(dx,dy)),24),m,(x1+x2)/2,(y1+y2)/2,z);
  p.rotation.z = Math.atan2(-dx,dy) + (dy<0?Math.PI:0);
  if(dy<0) p.rotation.z = Math.atan2(dx,-dy);
  return p;
}
function group(parent,px,py){
  const g = new THREE.Group(); g.userData.o=[px,py];
  g.position.set(X(px),Y(py),0); parent.add(g); return g;
}
function arc(g,m,px,py,z,r,t,start,len){
  const p = at(g,new THREE.TorusGeometry(S(r),S(t),8,24,len),m,px,py,z); p.rotation.z=start; return p;
}

// head
const head = group(robot,511,480);
oval(head,body,511,300,0,205,178,170);
oval(head,steel,511,333,128,162,128,62);
oval(head,steel,511,183,128,68,55,45);
[140,154,168].forEach(y=>at(head,box(S(70),S(6),S(8)),black,511,y,174));
[-1,1].forEach(s=>{
  const e = 511+s*93;
  oval(head,glow,e,323,178,49,52,18);
  oval(head,black,e,325,194,27,29,8);
  oval(head,white,e+10,310,203,9,9,4);
  arc(head,black,511+s*100,285,182,45,6,Math.PI*0.25,Math.PI*0.5);
  oval(head,steel,511+s*215,330,0,42,75,75);
  oval(head,glow,511+s*250,330,0,12,48,48);
});
const mouth = at(head,new THREE.CircleGeometry(S(50),24,Math.PI,Math.PI),black,511,392,192);
oval(head,pink,511,427,193,24,11,4);
oval(head,body,511,122,0,45,22,45);
rod(head,steel,511,115,511,50,11);
oval(head,glow,511,30,0,31,31,31);

// neck, chest, waist, hips
rod(robot,dark,511,460,511,540,52);
oval(robot,body,511,628,0,160,115,105);
oval(robot,steel,511,626,98,62,62,22);
const core = oval(robot,glow,511,630,117,39,39,18);
[-1,1].forEach(s=>{
  [610,630,650].forEach(y=>at(robot,box(S(46),S(9),S(14)),dark,511+s*110,y,82).rotation.z=-s*0.35);
  oval(robot,steel,511+s*75,718,60,62,32,45);
});
rod(robot,dark,511,720,511,800,78,72);
rod(robot,steel,511,775,511,815,108);
oval(robot,body,511,850,0,95,80,80);

// arms (mirrored); order [left, right] so Wave lifts the right one
const arms = [-1,1].map(s=>{
  const m = v=>511+s*v, a = group(robot,m(175),575);
  oval(a,dark,m(165),585,0,42,42,42);
  oval(a,body,m(222),565,0,60,62,62);
  rod(a,steel,m(222),600,m(265),710,38,32);
  oval(a,dark,m(268),718,0,42,42,42);
  rod(a,body,m(285),735,m(340),850,44,48);
  rod(a,steel,m(300),757,m(325),815,16,16,40);
  oval(a,dark,m(345),868,0,34,26,34);
  oval(a,body,m(365),915,0,42,52,36);
  [-28,0,28].forEach(d=>{
    rod(a,steel,m(362+d),950,m(362+d),1025,13,12,8);
    oval(a,body,m(362+d),985,8,16,11,16);
  });
  rod(a,steel,m(328),915,m(300),975,15);
  return a;
});

// legs
[-1,1].forEach(s=>{
  const m = v=>511+s*v, leg = group(robot,m(110),880); leg.userData.limb='leg';
  oval(leg,body,m(130),875,0,55,65,55);
  rod(leg,steel,m(110),880,m(123),1045,62,45);
  oval(leg,dark,m(123),1068,0,62,38,42);
  oval(leg,body,m(123),1095,30,48,55,45);
  rod(leg,body,m(130),1120,m(140),1290,52,68);
  rod(leg,steel,m(133),1150,m(137),1260,25,17,62);
  rod(leg,dark,m(140),1290,m(143),1380,38);
  oval(leg,body,m(150),1415,25,92,65,115);
  oval(leg,steel,m(150),1440,55,85,48,105);
  oval(leg,dark,m(150),1488,35,100,32,125);
  oval(leg,glow,m(150),1470,158,45,14,8);
});

head.userData.limb='head'; arms.forEach(a=>a.userData.limb='arm');
const limbs = robot.children.filter(c=>c.userData.limb);
const shade = new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.ShadowMaterial({opacity:0.35}));
shade.rotation.x = -Math.PI/2; shade.receiveShadow = true; scene.add(shade);

// kids' controls
const $ = id=>document.getElementById(id), el = renderer.domElement;
let drag = null;
// every character on the land has its own place, size, speed, colour and walk
const hero = {name:'robot', obj:robot, limbs, mid:5, size:0.7, speed:4.2, on:true, goal:null, stride:0, hello:0, flat:false}; // speed: steps of the floor per second
const actors = [hero];
let cur = hero, picked = false; // cur: the one the child plays with; picked: its rectangle is showing
// from the feet to the middle of a character, following its tilt
const off = (a=cur)=>new THREE.Vector3(0,a.mid*a.size,0).applyQuaternion(a.obj.quaternion);
const middle = (a=cur)=>off(a).add(a.obj.position);

// soft patch under the feet, so the robot looks landed and not floating, even up high
const blobArt = document.createElement('canvas'); blobArt.width = blobArt.height = 64;
const pen = blobArt.getContext('2d'), fade = pen.createRadialGradient(32,32,4,32,32,32);
fade.addColorStop(0,'rgba(0,0,0,.8)'); fade.addColorStop(1,'rgba(0,0,0,0)');
pen.fillStyle = fade; pen.fillRect(0,0,64,64);
function newBlob(){
  const b = new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(blobArt),depthWrite:false}));
  scene.add(b); return b;
}
function newRing(colour){
  const r = new THREE.Mesh(new THREE.TorusGeometry(0.7,0.12,8,32),new THREE.MeshBasicMaterial({color:colour}));
  r.rotation.x = Math.PI/2; r.visible = false; scene.add(r); return r;
}
hero.blob = newBlob(); hero.ring = newRing(0xffe45c);
function place(a=cur){
  a.obj.scale.setScalar(a.size);
  const c = middle(a), y = c.y-a.mid*a.size;
  if(a===hero) shade.position.set(c.x,y,c.z);
  a.blob.position.set(c.x,y,c.z); a.blob.scale.set(6.5*a.size,1.5*a.size,1);
}
// turn the chosen one around its own middle (a flat picture flips like a card)
const UP = new THREE.Vector3(0,1,0), ACROSS = new THREE.Vector3(1,0,0);
function face(a){
  const c = Math.cos(a.spin); a.inner.scale.x = Math.abs(c)<0.08 ? (c<0?-0.08:0.08) : c;
}
function turn(yaw,pitch){
  if(cur.flat){ cur.spin += yaw; face(cur); return; }
  const c = middle();
  cur.obj.rotateOnWorldAxis(UP,yaw); cur.obj.rotateOnWorldAxis(ACROSS,pitch);
  cur.obj.position.copy(c.sub(off())); place();
}
function upright(a=cur){
  if(a.flat) return;
  const c = middle(a), f = new THREE.Vector3(0,0,1).applyQuaternion(a.obj.quaternion), heading = Math.atan2(f.x,f.z);
  a.obj.rotation.set(0,heading,0); a.obj.position.copy(c.sub(off(a))); place(a);
}
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const ray = new THREE.Raycaster(), pt = new THREE.Vector2();
function aim(x,y){
  pt.set(x/innerWidth*2-1, 1-y/innerHeight*2);
  camera.updateMatrixWorld(); ray.setFromCamera(pt,camera);
}
// point under the finger, on an upright plane at the character's depth
const wall = new THREE.Plane(), facing = new THREE.Vector3();
function onWall(x,y){
  aim(x,y);
  wall.setFromNormalAndCoplanarPoint(camera.getWorldDirection(facing),cur.obj.position);
  return ray.ray.intersectPlane(wall,new THREE.Vector3());
}
// keep the middle of the character on the screen
function keepOnScreen(){
  camera.updateMatrixWorld();
  const mid = middle(), n = mid.clone().project(camera);
  n.x = clamp(n.x,-1,1); n.y = clamp(n.y,-1,1);
  cur.obj.position.add(n.unproject(camera).sub(mid)); place();
}
// what is under the finger: whose arm, leg, head or body, or nothing
function hitAt(x,y){
  aim(x,y);
  const onLand = actors.filter(a=>a.on && a.obj.visible);
  onLand.forEach(a=>a.obj.updateMatrixWorld(true));
  for(const hit of ray.intersectObjects(onLand.map(a=>a.obj),true)){
    if(hit.object.userData.solid && !hit.object.userData.solid(hit.uv)) continue; // see-through corner of a picture
    let limb = null, actor = null;
    for(let o = hit.object; o; o = o.parent){
      if(!limb && o.userData.limb) limb = o;
      actor = actor || onLand.find(a=>a.obj===o);
    }
    return {actor, limb, body:!limb};
  }
  return {};
}
// little fingers: a near miss still counts
function touched(x,y){
  let found = hitAt(x,y);
  if(found.actor) return found;
  for(let i=0;i<8;i++){
    const h = hitAt(x+Math.cos(i*Math.PI/4)*18, y+Math.sin(i*Math.PI/4)*18);
    if(h.limb) return h;
    if(h.body) found = h;
  }
  return found;
}

// an arm or leg points at the finger. Finger on the part's joint: reaches to the front;
// further out: flat, towards the finger; very far (over 2.5 limb lengths): swings to the back
function pointPart(l,x,y){
  camera.updateMatrixWorld(); cur.obj.updateMatrixWorld(true);
  const joint = l.getWorldPosition(new THREE.Vector3());
  const toPx = v=>{ const n = v.clone().project(camera); return new THREE.Vector2((n.x+1)/2*innerWidth,(1-n.y)/2*innerHeight); };
  const at = toPx(joint);
  if(cur.flat){
    const dx = (x-at.x)*Math.sign(cur.inner.scale.x), dy = at.y-y;
    if(l.userData.limb==='head') l.rotation.z = clamp(-dx/220,-0.55,0.55);
    else { const t = Math.atan2(dy,dx)-l.userData.rest; l.rotation.z = Math.atan2(Math.sin(t),Math.cos(t)); }
    return;
  }
  const side = Math.sign(l.position.x) || 1;
  const rest = l.userData.limb==='arm' ? new THREE.Vector3(side*1.27,-2.27,0) : new THREE.Vector3(side*0.27,-3.73,0);
  const reach = Math.max(20,at.distanceTo(toPx(joint.clone().add(new THREE.Vector3(0,rest.length()*cur.size,0)))));
  const sx = x-at.x, sy = at.y-y, far = Math.hypot(sx,sy);
  if(l.userData.limb==='head'){
    l.rotation.set(clamp(-Math.atan2(sy,reach),-0.6,0.6), clamp(Math.atan2(sx,reach)-Math.atan2(2*(robot.quaternion.x*robot.quaternion.z+robot.quaternion.w*robot.quaternion.y),1-2*(robot.quaternion.x**2+robot.quaternion.y**2)),-1.4,1.4), 0);
    return;
  }
  const n = far/reach, a = Math.min((Math.min(n,1)+Math.max(0,n-2.5))*Math.PI/2,Math.PI*0.83), k = far ? Math.sin(a)/far : 0;
  const dir = new THREE.Vector3(sx*k,sy*k,Math.cos(a)).applyQuaternion(robot.quaternion.clone().invert());
  l.quaternion.setFromUnitVectors(rest.normalize(),dir.normalize());
}

// one play mode: what the finger does decides the action
const fingers = new Map(); let pinch = null;
const apart = ()=>{ const [p,q] = [...fingers.values()]; return Math.hypot(p.x-q.x,p.y-q.y); };
el.onpointerdown = e=>{
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  el.setPointerCapture(e.pointerId);
  if(fingers.size===2){ // two fingers: bigger or smaller
    const under = touched(e.clientX,e.clientY).actor;
    if(under && !(drag && drag.body)) select(under);
    if(cur.on){ stopWalk(); setPicked(true); pinch = {from:Math.max(20,apart()), size:cur.size}; }
    drag = null; return;
  }
  if(drag || pinch) return;
  const closing = !$('panel').hidden || !$('how').hidden;
  closeMenus(); tipOff(); $('say').classList.add('quiet');
  const {actor=null, limb=null} = touched(e.clientX,e.clientY), body = !!actor && !limb;
  const setting = picked && !actor; // a touch outside the rectangle sets it
  if(setting) setPicked(false);
  const again = !!actor && picked && actor===cur, walking = !!actor && !!actor.goal;
  if(actor){ select(actor); stopWalk(); setPicked(true); } // touch a character to stop and choose it
  drag = {id:e.pointerId, x:e.clientX, y:e.clientY, sx:e.clientX, sy:e.clientY, limb, body, moved:false, closing:closing||setting, again, walking};
};
el.onpointermove = e=>{
  if(fingers.has(e.pointerId)) fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinch){ if(fingers.size===2) setSize(pinch.size*apart()/pinch.from); return; }
  if(!drag || e.pointerId!==drag.id) return;
  if(!drag.moved){
    if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<=14) return; // still a tap
    drag.moved = true; stopWalk();
  }
  const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
  drag.x = e.clientX; drag.y = e.clientY;
  if(drag.body){ // slide the body: carry the character anywhere
    const from = onWall(drag.x-dx,drag.y-dy), to = onWall(drag.x,drag.y);
    if(from && to){ cur.obj.position.add(to.sub(from)); keepOnScreen(); }
  } else if(drag.limb) pointPart(drag.limb,drag.x,drag.y);
  else if(cur.on) turn(dx/innerWidth*Math.PI*2, dy/innerHeight*Math.PI*2); // slide the empty space: spin
};
el.onpointerup = e=>{
  fingers.delete(e.pointerId);
  if(pinch){ if(!fingers.size) pinch = null; return; }
  if(!drag || e.pointerId!==drag.id) return;
  if(drag.body && drag.moved && overRow(e.clientX,e.clientY)) leave(cur); // carried back up to the row
  else if(!drag.moved){
    if(drag.again && !drag.walking) sayHello(cur);
    else if(!drag.limb && !drag.body && !drag.closing && cur.on) walkTo(drag.sx,drag.sy);
  }
  drag = null;
};
el.onpointercancel = e=>{ fingers.delete(e.pointerId); drag = null; if(!fingers.size) pinch = null; };
el.addEventListener('wheel',e=>{ e.preventDefault(); if(cur.on){ setPicked(true); setSize(cur.size*(e.deltaY<0?1.08:1/1.08)); } },{passive:false});
$('sana').onclick = ()=>$('say').classList.toggle('quiet');

// the two drop-downs: How to Play and Settings
function drop(btn,list,open){ $(list).hidden = !open; $(btn).setAttribute('aria-expanded',open); }
function closeMenus(){ drop('howbtn','how',false); drop('menu','panel',false); }
function tipOff(){ if($('tip')) $('tip').hidden = true; }
[['howbtn','how'],['menu','panel']].forEach(([btn,list])=>$(btn).onclick = ()=>{
  const open = $(list).hidden; closeMenus(); tipOff(); drop(btn,list,open);
});
$('update').onclick = ()=>location.reload(); // fetches the newest version when online

// Demo: shows every function, with a finger where the child would touch. Any touch ends it
const finger = document.createElement('div');
finger.id = 'finger'; finger.textContent = '\u{1F446}'; finger.hidden = true; document.body.append(finger);
const words = document.querySelector('#words span'), allTips = words.textContent;
function screenOf(v){
  camera.updateMatrixWorld(); const n = v.clone().project(camera);
  return [(n.x+1)/2*innerWidth,(1-n.y)/2*innerHeight];
}
const onRobot = (o,x,y,z)=>{ robot.updateMatrixWorld(true); return screenOf(o.localToWorld(new THREE.Vector3(x,y,z))); };
const onButton = id=>{ const r = $(id).getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]; };
function point([x,y]){ finger.hidden = false; finger.style.left = x+'px'; finger.style.top = y+'px'; }
const wave = k=>Math.sin(k*Math.PI); // 0 -> 1 -> 0
const chest = ()=>onRobot(robot,0,6,0.8);
// each step: words, seconds, what happens (k runs from 0 to 1)
const STEPS = [
  ['\u{1F446} Tap a spot and I walk there', 4, k=>{
    if(!demo.once){ demo.once = true; walkTo(innerWidth*0.72,innerHeight*0.9); }
    point([innerWidth*0.72,innerHeight*0.9]); }],
  ['\u{1F6D1} Tap me and I stop', 3, k=>{
    if(!demo.once){ demo.once = true; walkTo(innerWidth*0.25,innerHeight*0.9); }
    if(k<0.4) finger.hidden = true; else { stopWalk(); point(chest()); } }],
  ['\u270B Slide my body to move me anywhere', 4, k=>{
    if(!demo.once){ demo.once = true; robot.rotation.set(0,0,0); demo.from = robot.position.clone(); }
    robot.position.set(demo.from.x+3*wave(k), demo.from.y+1*wave(k), demo.from.z); place(); point(chest()); }],
  ['\u{1F4AA} Slide my arm to move it', 3, k=>{
    arms[1].rotation.set(0,0,2.3*wave(k)); point(onRobot(arms[1],1.27,-2.27,0)); }],
  ['\u{1F642} Slide my head to turn it', 3, k=>{
    head.rotation.set(0,Math.sin(k*Math.PI*2),0); point(onRobot(head,Math.sin(k*Math.PI*2),1,1)); }],
  ['\u{1F9B5} Slide my leg to kick', 3, k=>{
    const leg = limbs.filter(l=>l.userData.limb==='leg')[1];
    leg.rotation.set(-0.8*wave(k),0,0.5*wave(k)); point(onRobot(leg,0.27,-3.73,0.3)); }],
  ['\u{1F504} Slide the empty space to spin me', 3, k=>{
    turn((k-demo.last)*Math.PI*2,0); point([innerWidth*(0.12+0.25*k),innerHeight*0.6]); }],
  ['\u{1F3A8} Tap the color dot for a new color', 3, k=>{
    const n = Math.floor(k*3.99);
    paint(palette[(palette.indexOf(demo.color)+n)%palette.length]); point(onButton('dot')); }],
  ['\u{1F465} Drag a friend from the top row', 4, k=>{
    const [x,y] = onButton('pick-tiger'), t = Math.min(1,k*1.4);
    point([x+(innerWidth*0.75-x)*t, y+(innerHeight*0.8-y)*t]); }],
  ['\u2795 Tap me, then pull a corner to resize', 3, ()=>point(onButton('bigger'))],
  ['\u2699\uFE0F Settings has walk speed and size', 3, ()=>point(onButton('menu'))],
  ['\u21BA Tap New to start again', 3, ()=>point(onButton('new'))],
];
let demo = null;
function showStep(n){
  demo.step = n; demo.time = 0; demo.last = 0; demo.once = false;
  words.textContent = STEPS[n][0];
}
function playDemo(dt){
  const [,seconds,act] = STEPS[demo.step];
  demo.time += dt;
  const k = Math.min(1,demo.time/seconds);
  act(k); if(!demo) return;
  demo.last = k;
  if(k<1) return;
  if(demo.step===STEPS.length-1){ stopDemo(); return; }
  stopWalk(); limbs.forEach(l=>l.rotation.set(0,0,0));
  showStep(demo.step+1);
}
function stopDemo(){
  if(!demo) return;
  paint(demo.color); demo = null;
  finger.hidden = true; words.textContent = allTips;
  actors.forEach(a=>{ a.obj.visible = a.blob.visible = a.on; });
  $('say').classList.remove('demoing'); $('demo').setAttribute('aria-pressed',false);
  $('demo').innerHTML = '&#128070; Demo'; resetRobot();
}
$('demo').onclick = ()=>{
  if(demo){ stopDemo(); return; }
  closeMenus(); tipOff(); setPicked(false);
  actors.forEach(a=>{ stopWalk(a); a.hello = 0; rest(a); a.obj.visible = a.blob.visible = false; });
  hero.on = true; hero.obj.visible = hero.blob.visible = true; select(hero); marks(); resetRobot();
  demo = {color:'#'+body.color.getHexString()}; showStep(0);
  $('say').classList.remove('quiet'); $('say').classList.add('demoing');
  $('demo').setAttribute('aria-pressed',true); $('demo').textContent = 'Stop demo';
};
// touching anything else ends the demo first
document.addEventListener('pointerdown',e=>{ if(!e.target.closest('#demo')) stopDemo(); },true);

// full screen: only the play area and the small square
function setFull(on){
  document.body.classList.toggle('full',on); $('full').setAttribute('aria-pressed',on);
  closeMenus(); tipOff();
}
$('full').onclick = ()=>{
  const on = !document.body.classList.contains('full'), root = document.documentElement;
  setFull(on);
  const go = on ? root.requestFullscreen || root.webkitRequestFullscreen
                : (document.fullscreenElement || document.webkitFullscreenElement) && (document.exitFullscreen || document.webkitExitFullscreen);
  if(go){ const p = go.call(on ? root : document); if(p) p.catch(()=>{}); }
};
['fullscreenchange','webkitfullscreenchange'].forEach(n=>document.addEventListener(n,()=>{
  if(!document.fullscreenElement && !document.webkitFullscreenElement) setFull(false);
}));

$('body').oninput = e=>paint(e.target.value);
[['silver',steel],['joint',dark]].forEach(([id,m])=>$(id).oninput = e=>m.color.set(e.target.value));
$('speed').oninput = e=>cur.speed = +e.target.value;
function setSize(v,a=cur){
  a.size = clamp(v,0.2,1.2); place(a);
  if(a===cur) $('size').value = a.size;
}
$('size').oninput = e=>{ if(cur.on) setPicked(true); setSize(+e.target.value); };
$('smaller').onclick = ()=>{ if(cur.on){ setPicked(true); setSize(cur.size/1.18); } };
$('bigger').onclick = ()=>{ if(cur.on){ setPicked(true); setSize(cur.size*1.18); } };
function rest(a){
  a.limbs.forEach(l=>{ l.rotation.set(0,0,0); if(l.userData.base) l.position.copy(l.userData.base); });
  if(a.flat){ a.inner.position.y = 0; a.inner.rotation.z = 0; }
}
function resetRobot(){
  stopWalk(); rest(cur); cur.hello = 0;
  cur.obj.rotation.set(0,0,0); cur.obj.position.set(0,0,0);
  if(cur.flat){ cur.spin = 0; face(cur); }
  place();
}
$('reset').onclick = ()=>{ stopDemo(); resetRobot(); };
// New: friends go home to the row, the robot starts again
$('new').onclick = ()=>{
  stopDemo(); actors.slice(1).forEach(a=>leave(a));
  hero.on = true; hero.obj.visible = hero.blob.visible = true;
  select(hero); setPicked(false); setSize(0.7); marks(); resetRobot();
};

// Walk: touch a point and the chosen one turns to it and walks there
const floorPlane = new THREE.Plane(new THREE.Vector3(0,1,0),0), spot = new THREE.Vector3();
// always on the ground: low on the screen is near, higher is farther back
function groundAt(x,y){
  aim(x,y);
  const z = ray.ray.intersectPlane(floorPlane,spot) ? clamp(spot.z,farZ,6) : farZ; // stays on the picture's ground
  const t = (z-ray.ray.origin.z)/ray.ray.direction.z;
  const half = Math.max(0,(camera.position.z-z)*0.466*camera.aspect-2);
  return {x:clamp(ray.ray.origin.x+ray.ray.direction.x*t,-half,half), y:0, z};
}
function walkTo(x,y,a=cur){
  upright(a); a.hello = 0; rest(a); a.goal = groundAt(x,y);
  a.ring.position.set(a.goal.x,0.1,a.goal.z); a.ring.visible = true;
}
function stopWalk(a=cur){
  if(!a.goal) return;
  const head = a.limbs.find(l=>l.userData.limb==='head'), tilt = head && head.rotation.clone();
  a.goal = null; a.ring.visible = false; rest(a);
  if(head) head.rotation.copy(tilt);
}
function step(a,dt){
  const p = a.obj.position, dx = a.goal.x-p.x, dy = a.goal.y-p.y, dz = a.goal.z-p.z, d = Math.hypot(dx,dy,dz);
  if(d<0.1){ stopWalk(a); return; }
  const m = Math.min(d,a.speed*dt); // same speed on every screen
  a.stride += dt*8*Math.max(0.6,a.speed/4.2); p.x += dx/d*m; p.y += dy/d*m; p.z += dz/d*m;
  const swing = Math.sin(a.stride)*0.5;
  const legs = a.limbs.filter(l=>l.userData.limb==='leg'), hands = a.limbs.filter(l=>l.userData.limb==='arm');
  if(!a.flat){
    a.obj.rotation.set(0,Math.atan2(dx,dz),0); // face and body towards the ring
    legs.forEach((l,i)=>l.rotation.set(i?swing:-swing,0,0));
    hands.forEach((h,i)=>h.rotation.set(i?-swing:swing,0,0));
  } else {
    if(a.faces && Math.abs(dx)>0.3){ a.spin = dx*a.faces>0 ? 0 : Math.PI; face(a); }
    legs.forEach((l,i)=>l.position.y = l.userData.base.y+Math.max(0,i?swing:-swing)*1.1);
    hands.forEach(h=>h.rotation.z = swing*0.35);
    a.inner.position.y = Math.abs(Math.sin(a.stride))*(legs.length?0.25:0.9);
    a.inner.rotation.z = Math.sin(a.stride)*(legs.length?0.03:0.07);
  }
  place(a);
}
// hello: a hop and a wave
function sayHello(a){ stopWalk(a); rest(a); a.hello = 1.4; }
function greet(a,dt){
  a.hello = Math.max(0,a.hello-dt);
  if(!a.hello){ rest(a); return; }
  const k = 1-a.hello/1.4, up = Math.abs(Math.sin(k*Math.PI*2)), hand = a.limbs.filter(l=>l.userData.limb==='arm')[1];
  if(a.flat) a.inner.position.y = up*(hand?0.8:2);
  if(hand) hand.rotation.z = Math.sin(k*Math.PI)*(2+Math.sin(k*Math.PI*8)*0.35);
}

// friends: flat pictures that live on the same land
function friend(name){
  const f = FRIENDS[name], u = f.H/f.h, obj = new THREE.Group(), inner = new THREE.Group();
  obj.add(inner); scene.add(obj);
  const a = {name, obj, inner, limbs:[], mid:f.H/2, size:0.55, speed:4.2, on:false, goal:null, stride:0, hello:0,
    flat:true, spin:0, faces:{cat:-1,tiger:1}[name]||0, mats:[], tint:0, blob:newBlob(), ring:newRing(0xffe45c)};
  f.parts.forEach(p=>{
    const [l,t,r,b] = p.box, w = r-l, h = b-t;
    const mt = new THREE.MeshBasicMaterial({alphaTest:0.5, side:THREE.DoubleSide, visible:false});
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w*u,h*u),mt);
    const img = new Image();
    img.onload = ()=>{
      const map = new THREE.Texture(img); map.needsUpdate = true;
      if(THREE.SRGBColorSpace) map.colorSpace = THREE.SRGBColorSpace;
      mt.map = map; mt.visible = true; mt.needsUpdate = true;
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'); g.drawImage(img,0,0);
      try{
        const px = g.getImageData(0,0,w,h).data;
        mesh.userData.solid = uv=>px[(Math.min(h-1,Math.floor((1-uv.y)*h))*w+Math.min(w-1,Math.floor(uv.x*w)))*4+3]>60;
      }catch(e){}
    };
    img.src = 'assets/friends/'+p.f;
    a.mats.push(mt);
    const at = (x,y)=>new THREE.Vector2((x-f.w/2)*u,(f.h-y)*u), mid = at(l+w/2,t+h/2);
    const z = {head:0.12, arm:0.08, leg:-0.05}[p.limb] || 0;
    if(!p.limb){ mesh.position.set(mid.x,mid.y,0); inner.add(mesh); return; }
    const pivot = new THREE.Group(), j = at(...p.joint), tip = at(...p.tip);
    pivot.position.set(j.x,j.y,z); mesh.position.set(mid.x-j.x,mid.y-j.y,0);
    pivot.add(mesh); inner.add(pivot);
    pivot.userData = {limb:p.limb, rest:Math.atan2(tip.y-j.y,tip.x-j.x), base:pivot.position.clone()};
    a.limbs.push(pivot);
  });
  obj.visible = a.blob.visible = false; actors.push(a); return a;
}
Object.keys(FRIENDS).forEach(friend);

const byName = n=>actors.find(a=>a.name===n);
function select(a){
  cur = a; $('speed').value = a.speed; $('size').value = a.size;
  $('dot').style.background = a.flat ? swatch(a.tint) : '#'+body.color.getHexString();
}
function marks(){ actors.forEach(a=>$('pick-'+a.name).setAttribute('aria-pressed',a.on)); }
function enter(a,x,y){
  stopWalk(a); rest(a); a.on = true; a.obj.visible = a.blob.visible = true;
  a.obj.rotation.set(0,0,0); a.obj.position.copy(groundAt(x,y)); place(a);
  select(a); setPicked(true); marks(); sayHello(a);
}
function leave(a){
  stopWalk(a); rest(a);
  if(a.flat){ a.size = 0.55; a.spin = 0; face(a); a.tint = 0; a.mats.forEach(m=>m.color.set(tints[0])); } a.on = false; a.hello = 0; a.obj.visible = a.blob.visible = false;
  if(a===cur){ setPicked(false); const next = actors.find(o=>o.on); if(next) select(next); }
  marks();
}
function overRow(x,y){
  const r = $('friends').getBoundingClientRect();
  return r.width>0 && y<r.bottom+6 && x>r.left-20 && x<r.right+20;
}

// drag a thumbnail down onto the land (or just tap it)
document.querySelectorAll('#friends button').forEach(btn=>{
  const a = byName(btn.id.slice(5));
  let from = null, ghost = null;
  const done = ()=>{ if(ghost) ghost.remove(); ghost = from = null; };
  btn.onpointerdown = e=>{
    if(from) return;
    closeMenus(); tipOff(); from = {id:e.pointerId, x:e.clientX, y:e.clientY}; btn.setPointerCapture(e.pointerId);
  };
  btn.onpointermove = e=>{
    if(!from || e.pointerId!==from.id) return;
    if(!ghost){
      if(Math.hypot(e.clientX-from.x,e.clientY-from.y)<=10) return;
      ghost = btn.querySelector('img').cloneNode(); ghost.id = 'ghost'; document.body.append(ghost);
    }
    ghost.style.left = e.clientX+'px'; ghost.style.top = e.clientY+'px';
  };
  btn.onpointerup = e=>{
    if(!from || e.pointerId!==from.id) return;
    const dragged = !!ghost, x = e.clientX, y = e.clientY;
    done();
    if(dragged){ if(!overRow(x,y)) enter(a,x,y); }
    else if(a.on){ select(a); setPicked(true); sayHello(a); }
    else { const i = actors.indexOf(a); enter(a,innerWidth*[0.5,0.18,0.82,0.3,0.72][i],innerHeight*[0.86,0.85,0.85,0.95,0.95][i]); }
  };
  btn.onpointercancel = done;
  btn.onclick = e=>{ if(!e.detail){ if(a.on) leave(a); else enter(a,innerWidth/2,innerHeight*0.86); } }; // keyboard
});

// the rectangle round the chosen one: pull a corner to resize, touch outside to set
const frame = $('frame');
function setPicked(on){ picked = on; if(!on) frame.hidden = true; }
const corner = new THREE.Vector3(), bounds = new THREE.Box3();
function screenBox(a){
  camera.updateMatrixWorld(); a.obj.updateMatrixWorld(true); bounds.setFromObject(a.obj);
  let l = 1e9, t = 1e9, r = -1e9, b = -1e9;
  for(let i=0;i<8;i++){
    const [x,y] = screenOf(corner.set(i&1?bounds.max.x:bounds.min.x, i&2?bounds.max.y:bounds.min.y, i&4?bounds.max.z:bounds.min.z));
    l = Math.min(l,x); r = Math.max(r,x); t = Math.min(t,y); b = Math.max(b,y);
  }
  return {l,t,r,b};
}
function drawFrame(){
  frame.hidden = !(picked && cur.on && !demo) || document.body.classList.contains('full');
  if(frame.hidden) return;
  const {l,t,r,b} = screenBox(cur);
  Object.assign(frame.style,{left:l+'px', top:t+'px', width:(r-l)+'px', height:(b-t)+'px'});
}
frame.querySelectorAll('i').forEach(h=>{
  let grip = null;
  h.onpointerdown = e=>{
    const {l,t,r,b} = screenBox(cur), x = (l+r)/2, y = (t+b)/2;
    stopWalk(); h.setPointerCapture(e.pointerId);
    grip = {id:e.pointerId, x, y, from:Math.max(20,Math.hypot(e.clientX-x,e.clientY-y)), size:cur.size};
  };
  h.onpointermove = e=>{ if(grip && e.pointerId===grip.id) setSize(grip.size*Math.hypot(e.clientX-grip.x,e.clientY-grip.y)/grip.from); };
  h.onpointerup = h.onpointercancel = ()=>grip = null;
});

const palette = ['#c81418','#2f8cff','#39c46a','#ff9f1c','#b45cff','#ff6fb5'];
const tints = ['#ffffff','#ff8a8a','#8fc2ff','#8fe8a8','#ffd27a','#d3a2ff'];
const swatch = i=>i ? tints[i] : 'conic-gradient(#ff6b6b,#ffd93d,#6bcb77,#4d96ff,#b45cff,#ff6b6b)'; // rainbow: its own colours
function paint(c){ body.color.set(c); $('body').value = c; if(!cur.flat) $('dot').style.background = c; }
$('dot').onclick = ()=>{
  if(!cur.flat){ paint(palette[(palette.indexOf($('body').value)+1)%palette.length]); return; }
  cur.tint = (cur.tint+1)%tints.length; cur.mats.forEach(m=>m.color.set(tints[cur.tint]));
  $('dot').style.background = swatch(cur.tint);
};

// background: meadow (first choice), house, or a picture from this device
const SCENES = {meadow:'assets/meadow.webp', house:'assets/background.png'};
let farZ = -9; // how far back the robot can walk on this picture
function setBg(src){ document.body.style.backgroundImage = `url("${src}")`; }
function keep(key,value){ try{ value===null ? localStorage.removeItem(key) : localStorage.setItem(key,value); }catch(e){} }
function scenePick(name){
  setBg(SCENES[name]); farZ = name==='meadow' ? -9 : -2;
  ['meadow','house'].forEach(n=>$(n).setAttribute('aria-pressed',n===name));
}
function ownPicture(src){
  setBg(src); farZ = -2;
  ['meadow','house'].forEach(n=>$(n).setAttribute('aria-pressed',false));
}
let scene0 = 'meadow', own = null;
try{ scene0 = localStorage.getItem('robotScene')==='house' ? 'house' : 'meadow'; own = localStorage.getItem('robotBg'); }catch(e){}
own ? ownPicture(own) : scenePick(scene0);
['meadow','house'].forEach(n=>$(n).onclick = ()=>{ scenePick(n); keep('robotBg',null); keep('robotScene',n); });
$('file').onchange = e=>{
  const f = e.target.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = ()=>{ ownPicture(r.result); keep('robotBg',null); keep('robotBg',r.result); };
  r.readAsDataURL(f);
};

function resize(){
  renderer.setSize(innerWidth,innerHeight);
  camera.aspect = innerWidth/innerHeight;
  camera.position.set(0,6,Math.max(17.5,10/camera.aspect));
  camera.lookAt(0,5,0); camera.updateProjectionMatrix();
}
addEventListener('resize',resize); resize(); place(); marks();

let last = 0;
renderer.setAnimationLoop(t=>{
  const dt = Math.min(0.1,(t-last)/1000); last = t;
  actors.forEach(a=>{ if(a.goal) step(a,dt); else if(a.hello) greet(a,dt); });
  if(demo) playDemo(dt);
  drawFrame();
  const k = S(39)*(1+Math.sin(t*0.005)*0.1); core.scale.set(k,k,S(18));
  renderer.render(scene,camera);
});
