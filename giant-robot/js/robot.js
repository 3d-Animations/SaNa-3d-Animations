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
let size = 0.7, speed = 4.2, drag = null; // speed: steps of the floor per second
// from the feet to the middle of the robot, following its tilt
const off = ()=>new THREE.Vector3(0,5*size,0).applyQuaternion(robot.quaternion);
const middle = ()=>off().add(robot.position);

// soft patch under the feet, so the robot looks landed and not floating, even up high
const blobArt = document.createElement('canvas'); blobArt.width = blobArt.height = 64;
const pen = blobArt.getContext('2d'), fade = pen.createRadialGradient(32,32,4,32,32,32);
fade.addColorStop(0,'rgba(0,0,0,.8)'); fade.addColorStop(1,'rgba(0,0,0,0)');
pen.fillStyle = fade; pen.fillRect(0,0,64,64);
const blob = new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(blobArt),depthWrite:false}));
scene.add(blob);
function place(){
  robot.scale.setScalar(size);
  const c = middle(); shade.position.set(c.x,c.y-5*size,c.z);
  blob.position.set(c.x,c.y-5*size,c.z); blob.scale.set(6.5*size,1.5*size,1);
}
// turn the robot around its own middle
const UP = new THREE.Vector3(0,1,0), ACROSS = new THREE.Vector3(1,0,0);
function turn(yaw,pitch){
  const c = middle();
  robot.rotateOnWorldAxis(UP,yaw); robot.rotateOnWorldAxis(ACROSS,pitch);
  robot.position.copy(c.sub(off())); place();
}
function upright(){
  const c = middle(), f = new THREE.Vector3(0,0,1).applyQuaternion(robot.quaternion), heading = Math.atan2(f.x,f.z);
  robot.rotation.set(0,heading,0); robot.position.copy(c.sub(off())); place();
}
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const ray = new THREE.Raycaster(), pt = new THREE.Vector2();
function aim(x,y){
  pt.set(x/innerWidth*2-1, 1-y/innerHeight*2);
  camera.updateMatrixWorld(); ray.setFromCamera(pt,camera);
}
// point under the finger, on an upright plane at the robot's depth
const wall = new THREE.Plane(), facing = new THREE.Vector3();
function onWall(x,y){
  aim(x,y);
  wall.setFromNormalAndCoplanarPoint(camera.getWorldDirection(facing),robot.position);
  return ray.ray.intersectPlane(wall,new THREE.Vector3());
}
// keep the middle of the robot on the screen
function keepOnScreen(){
  camera.updateMatrixWorld();
  const mid = middle(), n = mid.clone().project(camera);
  n.x = clamp(n.x,-1,1); n.y = clamp(n.y,-1,1);
  robot.position.add(n.unproject(camera).sub(mid)); place();
}
// what is under the finger: an arm, a leg, the head, the body or nothing
function hitAt(x,y){
  aim(x,y); robot.updateMatrixWorld();
  const hit = ray.intersectObject(robot,true)[0];
  for(let o = hit && hit.object; o; o = o.parent) if(o.userData.limb) return {limb:o};
  return {body:!!hit};
}
// little fingers: a near miss still counts
function touched(x,y){
  let found = hitAt(x,y);
  if(found.limb || found.body) return found;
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
  camera.updateMatrixWorld(); robot.updateMatrixWorld();
  const joint = l.getWorldPosition(new THREE.Vector3());
  const toPx = v=>{ const n = v.clone().project(camera); return new THREE.Vector2((n.x+1)/2*innerWidth,(1-n.y)/2*innerHeight); };
  const at = toPx(joint), side = Math.sign(l.position.x) || 1;
  const rest = l.userData.limb==='arm' ? new THREE.Vector3(side*1.27,-2.27,0) : new THREE.Vector3(side*0.27,-3.73,0);
  const reach = Math.max(20,at.distanceTo(toPx(joint.clone().add(new THREE.Vector3(0,rest.length()*size,0)))));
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
el.onpointerdown = e=>{
  if(drag) return;
  const closing = !$('panel').hidden || !$('how').hidden;
  closeMenus(); tipOff(); $('bubble').classList.add('quiet');
  const {limb=null, body=false} = touched(e.clientX,e.clientY);
  drag = {id:e.pointerId, x:e.clientX, y:e.clientY, sx:e.clientX, sy:e.clientY, limb, body, moved:false, closing};
  if(limb || body) stopWalk(); // touch the robot to stop it
  el.setPointerCapture(e.pointerId);
};
el.onpointermove = e=>{
  if(!drag || e.pointerId!==drag.id) return;
  if(!drag.moved){
    if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<=14) return; // still a tap
    drag.moved = true; stopWalk();
  }
  const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
  drag.x = e.clientX; drag.y = e.clientY;
  if(drag.body){ // slide the body: carry the robot anywhere
    const from = onWall(drag.x-dx,drag.y-dy), to = onWall(drag.x,drag.y);
    if(from && to){ robot.position.add(to.sub(from)); keepOnScreen(); }
  } else if(drag.limb) pointPart(drag.limb,drag.x,drag.y);
  else turn(dx/innerWidth*Math.PI*2, dy/innerHeight*Math.PI*2); // slide the empty space: spin
};
el.onpointerup = e=>{
  if(!drag || e.pointerId!==drag.id) return;
  if(!drag.moved && !drag.limb && !drag.body && !drag.closing) walkTo(drag.sx,drag.sy);
  drag = null;
};
el.onpointercancel = ()=>drag = null;
$('sana').onclick = ()=>$('bubble').classList.toggle('quiet');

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
const onRobot = (o,x,y,z)=>{ robot.updateMatrixWorld(); return screenOf(o.localToWorld(new THREE.Vector3(x,y,z))); };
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
  $('bubble').classList.remove('demoing'); $('demo').setAttribute('aria-pressed',false);
  $('demo').innerHTML = '&#128070; Demo'; resetRobot();
}
$('demo').onclick = ()=>{
  if(demo){ stopDemo(); return; }
  closeMenus(); tipOff(); resetRobot();
  demo = {color:$('body').value}; showStep(0);
  $('bubble').classList.remove('quiet'); $('bubble').classList.add('demoing');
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
$('speed').oninput = e=>speed = +e.target.value;
$('size').oninput = e=>{ size = +e.target.value; place(); };
function resetRobot(){
  stopWalk(); robot.rotation.set(0,0,0); robot.position.set(0,0,0);
  limbs.forEach(l=>l.rotation.set(0,0,0)); place();
}
$('reset').onclick = $('new').onclick = ()=>{ stopDemo(); resetRobot(); };

// Walk: touch a point and the robot turns to it and walks there
let goal = null;
const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7,0.12,8,32),new THREE.MeshBasicMaterial({color:0xffe45c}));
ring.rotation.x = Math.PI/2; ring.visible = false; scene.add(ring);
const floorPlane = new THREE.Plane(new THREE.Vector3(0,1,0),0), spot = new THREE.Vector3();
// always on the ground: low on the screen is near, higher is farther back
function walkTo(x,y){
  upright(); aim(x,y);
  const z = ray.ray.intersectPlane(floorPlane,spot) ? clamp(spot.z,-2,6) : -2; // stays on the picture's ground
  const t = (z-ray.ray.origin.z)/ray.ray.direction.z;
  const half = Math.max(0,(camera.position.z-z)*0.466*camera.aspect-2);
  goal = {x:clamp(ray.ray.origin.x+ray.ray.direction.x*t,-half,half), y:0, z};
  ring.position.set(goal.x,0.1,goal.z); ring.visible = true;
}
function stopWalk(){
  if(!goal) return;
  goal = null; ring.visible = false;
  limbs.forEach(l=>{ if(l.userData.limb!=='head') l.rotation.set(0,0,0); });
}
let stride = 0;
function step(dt){
  const p = robot.position, dx = goal.x-p.x, dy = goal.y-p.y, dz = goal.z-p.z, d = Math.hypot(dx,dy,dz);
  if(d<0.1){ stopWalk(); return; }
  const m = Math.min(d,speed*dt); // same speed on every screen
  stride += dt*8*Math.max(0.6,speed/4.2); p.x += dx/d*m; p.y += dy/d*m; p.z += dz/d*m;
  robot.rotation.set(0,Math.atan2(dx,dz),0); // face and body towards the ring
  const swing = Math.sin(stride)*0.5;
  limbs.filter(l=>l.userData.limb==='leg').forEach((l,i)=>l.rotation.set(i?swing:-swing,0,0));
  arms.forEach((a,i)=>a.rotation.set(i?-swing:swing,0,0));
  place();
}
const palette = ['#c81418','#2f8cff','#39c46a','#ff9f1c','#b45cff','#ff6fb5'];
function paint(c){ body.color.set(c); $('body').value = c; $('dot').style.background = c; }
$('dot').onclick = ()=>paint(palette[(palette.indexOf($('body').value)+1)%palette.length]);

// background picture, including one from the device's own storage
function setBg(src){ document.body.style.backgroundImage = `url("${src}")`; }
setBg(window.BG || 'assets/background.png');
try{ const saved = localStorage.getItem('robotBg'); if(saved) setBg(saved); }catch(e){}
$('file').onchange = e=>{
  const f = e.target.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = ()=>{ setBg(r.result); try{ localStorage.setItem('robotBg',r.result); }catch(e){ localStorage.removeItem('robotBg'); } };
  r.readAsDataURL(f);
};
$('home').onclick = ()=>{ setBg(window.BG || 'assets/background.png'); try{ localStorage.removeItem('robotBg'); }catch(e){} };

function resize(){
  renderer.setSize(innerWidth,innerHeight);
  camera.aspect = innerWidth/innerHeight;
  camera.position.set(0,6,Math.max(17.5,10/camera.aspect));
  camera.lookAt(0,5,0); camera.updateProjectionMatrix();
}
addEventListener('resize',resize); resize(); place();

let last = 0;
renderer.setAnimationLoop(t=>{
  const dt = Math.min(0.1,(t-last)/1000); last = t;
  if(goal) step(dt);
  if(demo) playDemo(dt);
  const k = S(39)*(1+Math.sin(t*0.005)*0.1); core.scale.set(k,k,S(18));
  renderer.render(scene,camera);
});
