const renderer = new THREE.WebGLRenderer({antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50,1,0.1,200);

scene.add(new THREE.HemisphereLight(0xffffff,0x7a9a60,0.8));
// a blue sky and green grass all round, for the shiny parts to reflect
{
  const c = document.createElement('canvas'); c.width = 8; c.height = 128;
  const g = c.getContext('2d'), sky = g.createLinearGradient(0,0,0,128);
  [[0,'#5aa9ee'],[0.45,'#eaf6ff'],[0.52,'#8cc45a'],[1,'#3f6b2a']].forEach(([at,col])=>sky.addColorStop(at,col));
  g.fillStyle = sky; g.fillRect(0,0,8,128);
  const map = new THREE.CanvasTexture(c); map.mapping = THREE.EquirectangularReflectionMapping;
  if(THREE.SRGBColorSpace) map.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(map).texture; pmrem.dispose(); map.dispose();
}
const sun = new THREE.DirectionalLight(0xfff2d0,0.95);
sun.position.set(6,14,9); sun.castShadow = true;
Object.assign(sun.shadow.camera,{left:-20,right:20,top:18,bottom:-8});
sun.shadow.mapSize.set(2048,2048); sun.shadow.radius = 4;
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
// walking speeds: each step is 1.6 times the one before (equal ratios, not equal amounts), so every change is felt alike
const SPEEDS = [2.1,3.36,5.38,8.6], PACES = ['Slow','Medium','Normal','Fast'], MEDIUM = SPEEDS[1];
const hero = {name:'robot', obj:robot, limbs, zones:{body:[body], joints:[dark], parts:[steel]}, mid:5, size:0.7, speed:MEDIUM, on:true, goal:null, stride:0, hello:0}; // speed: steps of the floor per second
const actors = [hero];
const friendShelf = $('friends');
BirdFriends.roster.forEach(({id,name}, index)=>{
  const button = document.createElement('button');
  button.id = 'pick-'+id; button.type = 'button'; button.hidden = true;
  button.dataset.robotAge = '5'; button.title = name;
  button.setAttribute('aria-label',name); button.setAttribute('aria-pressed','false');
  const thumb = document.createElement('span');
  thumb.className = 'bird-thumb'; thumb.setAttribute('aria-hidden','true');
  thumb.style.backgroundPosition = (index%7)*100/6+'% '+Math.floor(index/7)*100+'%';
  button.append(thumb); friendShelf.append(button);
});
const friendButtons = [...friendShelf.querySelectorAll('button[id^="pick-"]')];
const friendName = button=>button.id.slice(5);
const originalRoster = friendButtons.filter(button=>!button.dataset.robotAge);
let roster = originalRoster, robotAge, starter = hero;
hero.inner = new THREE.Group(); hero.inner.add(...robot.children); robot.add(hero.inner);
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
function newRing(){
  const r = new THREE.Mesh(new THREE.TorusGeometry(0.755,0.065,8,32),new THREE.MeshBasicMaterial({color:0xffe45c}));
  r.rotation.x = Math.PI/2; r.visible = false; scene.add(r); return r;
}
hero.blob = newBlob(); hero.ring = newRing();
function place(a=cur){
  a.obj.scale.setScalar(a.size);
  const c = middle(a), y = flies(a) ? 0 : c.y-a.mid*a.size; // a flyer's shadow stays on the grass
  a.blob.position.set(c.x,y,c.z); a.blob.scale.set(6.5*a.size,1.5*a.size,1);
}
// turn the chosen one around its own middle
const UP = new THREE.Vector3(0,1,0), ACROSS = new THREE.Vector3(1,0,0);
function turn(yaw,pitch){
  const c = middle();
  cur.obj.rotateOnWorldAxis(UP,yaw); cur.obj.rotateOnWorldAxis(ACROSS,pitch);
  cur.obj.position.copy(c.sub(off())); place();
}
function upright(a=cur){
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
    const handle = hit.object.userData.partHandle;
    let limb = handle && hit.object.parent.getObjectByName(handle), actor = null;
    for(let o = hit.object; o; o = o.parent){
      if(!limb && o.userData.limb) limb = o;
      actor = actor || onLand.find(a=>a.obj===o);
    }
    limb = limb || actor?.hitLimb?.(hit);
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
  // where the tip of the part is when nothing moves it
  const rest = l.userData.rest ? l.userData.rest.clone()
             : l.userData.limb==='arm' ? new THREE.Vector3(Math.sign(l.position.x)*1.27,-2.27,0)
             : new THREE.Vector3(Math.sign(l.position.x)*0.27,-3.73,0);
  const reach = Math.max(20,at.distanceTo(toPx(joint.clone().add(new THREE.Vector3(0,rest.length()*(l.isBone ? l.getWorldScale(new THREE.Vector3()).y : cur.size),0)))));
  const sx = x-at.x, sy = at.y-y, far = Math.hypot(sx,sy);
  if(l.userData.tiltRange){
    const limit = l.userData.tiltRange;
    l.rotation.set(clamp(-Math.atan2(sy,reach),-limit,limit),clamp(Math.atan2(sx,reach),-limit,limit),0);
    return;
  }
  if(l.userData.limb==='head'){
    l.rotation.set(clamp(-Math.atan2(sy,reach),-0.6,0.6), clamp(Math.atan2(sx,reach)-Math.atan2(2*(cur.obj.quaternion.x*cur.obj.quaternion.z+cur.obj.quaternion.w*cur.obj.quaternion.y),1-2*(cur.obj.quaternion.x**2+cur.obj.quaternion.y**2)),-1.4,1.4), 0);
    return;
  }
  const n = far/reach, a = Math.min((Math.min(n,1)+Math.max(0,n-2.5))*Math.PI/2,Math.PI*0.83), k = far ? Math.sin(a)/far : 0;
  if(l.userData.hinge || (l.isBone && ['knee','elbow','wrist'].includes(l.userData.limb))){
    const limit = {knee:[0,1.2],elbow:[-1.25,0],wrist:[-0.65,0.65]}[l.userData.limb];
    const direction = l.userData.limb==='knee' ? -1 : 1;
    l.rotation.x = clamp(direction*sy/reach,...limit);
    return;
  }
  const basis = l.isBone ? l.parent.getWorldQuaternion(new THREE.Quaternion()) : cur.obj.quaternion.clone();
  const dir = new THREE.Vector3(sx*k,sy*k,Math.cos(a)).applyQuaternion(basis.invert());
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
  const closing = !$('sounds').hidden || !$('how').hidden || !$('bgs').hidden;
  closeMenus(); tipOff(); $('say').classList.add('quiet');
  const {actor=null, limb=null} = touched(e.clientX,e.clientY), body = !!actor && !limb;
  const setting = picked && !actor; // a touch outside the rectangle sets it
  if(setting) setPicked(false);
  const again = !!actor && picked && actor===cur, walking = !!actor && !!actor.goal;
  if(actor){ select(actor); stopWalk(); setPicked(true); } // touch a character to stop and choose it
  drag = {id:e.pointerId, x:e.clientX, y:e.clientY, sx:e.clientX, sy:e.clientY, limb, body, moved:false, closing:closing||(setting && !cur.flight), again, walking};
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
  if(cur.on) moving(cur);
  drag.x = e.clientX; drag.y = e.clientY;
  if(drag.body){ // slide the body: carry the character anywhere
    const from = onWall(drag.x-dx,drag.y-dy), to = onWall(drag.x,drag.y);
    if(from && to){
      const offset = to.sub(from);
      const was = cur.drive && cur.obj.position.clone();
      cur.obj.position.add(offset);
      keepOnScreen();
      if(was){
        const x = cur.obj.position.x-was.x, z = cur.obj.position.z-was.z;
        const forward = x*Math.sin(cur.obj.rotation.y)+z*Math.cos(cur.obj.rotation.y);
        cur.roll(Math.sign(forward || x)*Math.hypot(x,z)/cur.size);
      }
    }
  } else if(drag.limb?.userData.control) {
    const {vertical,limits,horizontal,turnLimits} = drag.limb.userData.control;
    const rotation = drag.limb.rotation;
    const rotate = (axis, by, range)=>{
      if(axis) rotation[axis] = range ? clamp(rotation[axis]+by,...range) : (rotation[axis]+by)%(Math.PI*2);
    };
    const sensitivity = Math.PI/Math.max(90,innerHeight*0.27);
    const lift = vertical==='z' ? -dy*Math.sign(drag.limb.userData.rest.x || 1) : dy;
    rotate(vertical,lift*sensitivity,limits);
    rotate(horizontal,(horizontal==='z' ? -dx : dx)*sensitivity,turnLimits);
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
    else if(!drag.limb && !drag.body && !drag.closing && cur.on){
      if(cur.flight && roaming) setRoam(null);
      walkTo(drag.sx,drag.sy);
    }
  }
  drag = null;
};
el.onpointercancel = e=>{ fingers.delete(e.pointerId); drag = null; if(!fingers.size) pinch = null; };
el.addEventListener('wheel',e=>{ e.preventDefault(); if(cur.on){ setPicked(true); setSize(cur.size*(e.deltaY<0?1.08:1/1.08)); } },{passive:false});
$('sana').onclick = ()=>$('say').classList.toggle('quiet');

// the two drop-downs: How to Play and Settings
function drop(btn,list,open){ $(list).hidden = !open; $(btn).setAttribute('aria-expanded',open); }
function closeMenus(){ drop('howbtn','how',false); drop('sound','sounds',false); drop('bgbtn','bgs',false); }
function tipOff(){ if($('tip')) $('tip').hidden = true; }
[['howbtn','how'],['sound','sounds'],['bgbtn','bgs']].forEach(([btn,list])=>$(btn).onclick = ()=>{
  const open = $(list).hidden; closeMenus(); tipOff(); drop(btn,list,open);
});

// Demo: shows every function, with a finger where the child would touch. Any touch ends it
const finger = document.createElement('div');
finger.id = 'finger'; finger.textContent = '\u{1F446}'; finger.hidden = true; document.body.append(finger);
const words = document.querySelector('#words span'), robotTips = words.textContent;
const roverTips = 'Tap a spot and I roll there. Slide my body to move me. Slide my camera, antenna, sensor or collector to pose it. Slide the empty space to turn me. Tap Move for one rover, then the group. Tap a friend to show the resizing and turning corners.';
const birdTips = 'Tap the sky to fly or the grass to perch. The yellow ring shows where I will go. Slide my wing, beak, head, knees or tail. Slide the empty sky to turn me, or tap a bird to resize and rotate it.';
const roomTips = ()=>robotAge==='5' ? birdTips : robotAge==='4' ? roverTips : robotTips;
const ageHelp = [...document.querySelectorAll('[data-rover-help],[data-bird-help]')].map(item=>[item,item.textContent]);
// the scrolling tips bar is always in the third row. Extra tabs share that row and the bar fills the rest
function placeSay(){
  const say = $('say'), items = [];
  (function collect(el){ for(const c of el.children){ if(c===say) continue;
    if(getComputedStyle(c).display==='contents') collect(c); else items.push(c); } })($('top'));
  items.forEach(c=>c.style.order = ''); say.style.order = say.style.flexBasis = '';
  if(document.body.classList.contains('full')) return;
  say.style.display = 'none'; // measure the tab rows without the bar
  const shown = items.filter(c=>c.offsetParent).sort((a,b)=>a.offsetTop-b.offsetTop || a.offsetLeft-b.offsetLeft);
  const rows = []; let third = shown.length;
  shown.forEach((c,i)=>{ if(!rows.length || c.offsetTop-rows[rows.length-1]>10){ rows.push(c.offsetTop); if(rows.length===3) third = i; } });
  shown.forEach((c,i)=>c.style.order = i*2+2);
  say.style.display = '';
  // take tabs into the third row one by one, as long as the bar still fits beside them
  let at = third; say.style.order = at*2+1;
  while(rows.length>=3 && at<shown.length){
    say.style.order = (at+1)*2+1;
    const first = shown[third];
    if(say.offsetTop >= first.offsetTop+first.offsetHeight){ say.style.order = at*2+1; break; }
    at++;
  }
  say.style.flexBasis = rows.length<3 ? '100%' : ''; // only two rows of tabs: the bar is still the third
}
addEventListener('resize',placeSay); placeSay(); addEventListener('load',placeSay);
function screenOf(v){
  camera.updateMatrixWorld(); const n = v.clone().project(camera);
  return [(n.x+1)/2*innerWidth,(1-n.y)/2*innerHeight];
}
const onRobot = (o,x,y,z)=>screenOf(o.localToWorld(new THREE.Vector3(x,y,z)));
const onButton = id=>{ const r = $(id).getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]; };
function point([x,y]){ finger.hidden = false; finger.style.left = x+'px'; finger.style.top = y+'px'; }
const wave = k=>Math.sin(k*Math.PI); // 0 -> 1 -> 0
const chest = ()=>onRobot(demo.actor.obj,0,demo.actor.mid+1,0.8);
const demoPart = (kind,index=0)=>demo.actor.limbs.filter(l=>l.userData.limb===kind)[index];
const pointAtPart = (limb,x,y,z)=>{
  const target = limb.userData.rest;
  point(target ? onRobot(limb,...target.toArray()) : onRobot(limb,x,y,z));
};
// each step: words, seconds, what happens (k runs from 0 to 1)
const STEPS = [
  ['\u{1F446} Tap a spot and I walk there', 4, k=>{
    if(!demo.once){ demo.once = true; walkTo(innerWidth*0.72,innerHeight*0.9); }
    point([innerWidth*0.72,innerHeight*0.9]); }],
  ['\u{1F6D1} Tap me and I stop', 3, k=>{
    if(!demo.once){ demo.once = true; walkTo(innerWidth*0.25,innerHeight*0.9); }
    if(k<0.4) finger.hidden = true; else { stopWalk(); point(chest()); } }],
  ['\u270B Slide my body to move me anywhere', 4, k=>{
    const actor = demo.actor;
    if(!demo.once){ demo.once = true; actor.obj.rotation.set(0,actor.turned||0,0); demo.from = actor.obj.position.clone(); }
    actor.obj.position.set(demo.from.x+3*wave(k), demo.from.y+1*wave(k), demo.from.z); place(); point(chest()); }],
  ['\u{1F4AA} Slide my arm to move it', 3, k=>{
    const arm = demoPart('arm',1);
    if(arm){ arm.rotation.set(0,0,2.3*wave(k)); pointAtPart(arm,1.27,-2.27,0); }
    else {
      const foreleg = demoPart('leg',1);
      foreleg.rotation.set(-0.8*wave(k),0,0);
      demo.actor.flex?.();
      pointAtPart(foreleg,0,-2,0);
    } }],
  ['\u{1F642} Slide my head to turn it', 3, k=>{
    const head = demoPart('head');
    head.rotation.set(0,Math.sin(k*Math.PI*2),0); pointAtPart(head,Math.sin(k*Math.PI*2),1,1); }],
  ['\u{1F9B5} Slide my leg to kick', 3, k=>{
    const leg = demoPart('leg',1);
    leg.rotation.set(-0.8*wave(k),0,0.5*wave(k)); pointAtPart(leg,0.27,-3.73,0.3); }],
  ['\u{1F504} Slide the empty space to spin me', 3, k=>{
    turn((k-demo.last)*Math.PI*2,0); point([innerWidth*(0.12+0.25*k),innerHeight*0.6]); }],
  ['\u{1F3A8} Body, Joints and Parts change colours', 3, k=>{
    setColour(demo.actor,'body',1+Math.floor(k*3.99)); point(onButton('cbody')); }],
  ['\u{1F465} Drag a friend from the top row', 4, k=>{
    const button = roster.find(friend=>friend.id==='pick-tiger') || roster[0];
    const [x,y] = onButton(button.id), t = Math.min(1,k*1.4);
    point([x+(innerWidth*0.75-x)*t, y+(innerHeight*0.8-y)*t]); }],
  ['\u2795 Tap me, then pull a corner to resize', 3, ()=>point(chest())],
  ['\u{1F6B6} Speed: Slow, Medium, Normal, Fast', 3, ()=>point(onButton('pace'))],
  ['\u{1F46A} One tab: Alone walk, Group walk, stop', 3, ()=>point(onButton('walkmode'))],
  ['\u21BA Reset: everyone stands apart', 3, ()=>point(onButton('reset'))],
  ['\u{1F50A} Sound: music and walking sounds', 3, ()=>point(onButton('sound'))],
  ['\u21BA Tap New to start again', 3, ()=>point(onButton('new'))],
];
function roverDemoPart(index,k){
  const part = demo.actor.limbs[index%demo.actor.limbs.length];
  const {horizontal,turnLimits,vertical,limits} = part.userData.control;
  const axis = horizontal || vertical;
  const range = horizontal ? turnLimits : limits;
  const tip = wave(k);
  const extent = range && (Math.abs(range[0])>Math.abs(range[1]) ? range[0] : range[1]);
  part.rotation[axis] = (extent ?? 1.4)*tip;
  pointAtPart(part,0,0.4,0.35);
}
const ROVER_STEPS = {
  0:['Tap a spot and I roll there',4,STEPS[0][2]],
  3:['Slide my equipment to move it',3,k=>roverDemoPart(0,k)],
  4:['Slide another part to turn it',3,k=>roverDemoPart(1,k)],
  5:['Try the next moving part',3,k=>roverDemoPart(2,k)],
  11:['Move: one rover, all rovers, then stop',3,STEPS[11][2]],
  12:['Reset spaces the rovers apart',3,STEPS[12][2]],
  13:['Sound: music and rover sounds',3,STEPS[13][2]],
};
function birdDemoMove(k){
  const top = $('top').getBoundingClientRect().bottom;
  const x = innerWidth*0.69, y = top+(stageBottom()-top)*0.25;
  if(!demo.once){ demo.once = true; walkTo(x,y); }
  point([x,y]);
}
function birdDemoPose(kind,k,value){
  const part = demoPart(kind), axis = part.userData.control.vertical;
  part.rotation[axis] = value*wave(k);
  pointAtPart(part,0,0.4,0.35);
}
const BIRD_STEPS = {
  0:['Tap the sky to take off',4,birdDemoMove],
  1:['Tap Land to come down to the grass',4,()=>{
    if(!demo.once){ demo.once = true; landBirds(); }
    point(onButton('dance'));
  }],
  3:['Slide a wing to lift it',3,k=>birdDemoPose('wing',k,-0.9)],
  4:['Slide the beak to open it',3,k=>birdDemoPose('beak',k,0.56)],
  5:['Slide a knee to fold the leg',3,k=>birdDemoPose('knee',k,0.65)],
  11:['Fly: one bird, all birds, then stop',3,STEPS[11][2]],
  12:['Reset perches the birds apart',3,STEPS[12][2]],
  13:['Sound: music and Bird-Bot chirps',3,STEPS[13][2]],
};
const demoStep = n=>demo.actor.flight && BIRD_STEPS[n] || demo.actor.drive && ROVER_STEPS[n] || STEPS[n];
let demo = null;
function showStep(n){
  demo.step = n; demo.time = 0; demo.last = 0; demo.once = false;
  words.textContent = n===3 && !demo.actor.drive && !demo.actor.flight && !demoPart('arm') ? '\u{1F9B5} Slide a front leg to lift it' : demoStep(n)[0];
}
function playDemo(dt){
  const [,seconds,act] = demoStep(demo.step);
  demo.time += dt;
  const k = Math.min(1,demo.time/seconds);
  act(k); if(!demo) return;
  demo.last = k;
  if(k<1) return;
  if(demo.step===STEPS.length-1){ stopDemo(); return; }
  stopWalk(); demo.actor.limbs.forEach(l=>l.rotation.set(l.userData.restPitch ?? 0,0,0));
  showStep(demo.step+1);
}
function stopDemo(){
  if(!demo) return;
  setColour(demo.actor,'body',demo.colour); demo = null;
  finger.hidden = true; words.textContent = roomTips();
  actors.forEach(a=>{ a.obj.visible = a.blob.visible = a.on; });
  $('say').classList.remove('demoing'); $('demo').setAttribute('aria-pressed',false);
  $('demo').innerHTML = '&#128070; Demo'; resetRobot();
}
$('demo').onclick = ()=>{
  if(demo){ stopDemo(); return; }
  closeMenus(); tipOff(); setRoam(null); setPicked(false);
  actors.forEach(a=>{ stopWalk(a); a.hello = 0; rest(a); a.obj.visible = a.blob.visible = false; });
  const subject = (robotAge==='3' || robotAge==='4' || robotAge==='5') && cur.on ? cur : starter;
  subject.on = true; subject.obj.visible = subject.blob.visible = true; select(subject); marks(); resetRobot();
  demo = {actor:subject,colour:subject.pick.body}; showStep(0);
  $('say').classList.remove('quiet'); $('say').classList.add('demoing');
  $('demo').setAttribute('aria-pressed',true); $('demo').textContent = 'Stop demo';
};
// touching anything else ends the demo first
document.addEventListener('pointerdown',e=>{ if(!e.target.closest('#demo')) stopDemo(); },true);

function setSize(v,a=cur){ a.size = clamp(v,0.2,1.2); place(a); }
function rest(a){
  a.limbs.forEach(l=>{ l.rotation.set(l.userData.restPitch ?? 0,0,0); if(l.userData.base) l.position.copy(l.userData.base); });
  if(a.inner){ a.inner.position.set(0,0,0); a.inner.rotation.set(0,0,0); }
}
function resetRobot(){
  stopWalk(); rest(cur); cur.hello = 0;
  cur.obj.rotation.set(0,cur.turned||0,0); cur.obj.position.set(0,0,0);
  place();
}
// New: friends go home to the row, the robot starts again
function dinoStageSize(){ return innerHeight<=420 && innerWidth<=700 && innerWidth>innerHeight ? 0.5 : 0.7; }
function resetRound() {
  stopDemo(); setRoam(null);
  actors.filter(a=>a!==starter).forEach(leave);
  starter.on = true; starter.obj.visible = starter.blob.visible = true;
  select(starter); setPicked(false);
  if(starter.name==='dino-age3') starter.defaultStageSize = dinoStageSize();
  setSize(starter.defaultStageSize ?? 0.7); marks(); resetRobot();
  if(starter.drive) fitRoverStarter();
  if(starter.flight) fitBirdStarter();
}
$('new').onclick = resetRound;

// Age 4 uses the same stage, with ground targets kept above the common footer.
function roverGround(){
  const top = $('top').getBoundingClientRect().bottom;
  const bottom = document.querySelector('.three-footer')?.getBoundingClientRect().top || innerHeight;
  return {top:Math.max(top+38,innerHeight*0.66),bottom:bottom-25,header:top};
}
function fitRoverStarter(){
  const {bottom,header} = roverGround();
  const center = screenOf(starter.obj.position)[1];
  if(center>bottom) starter.obj.position.copy(feetAt(innerWidth/2,bottom));
  starter.defaultStageSize = innerWidth<650 ? 0.84 : 1.1;
  setSize(starter.defaultStageSize,starter);
  const b = screenBox(starter);
  const fit = Math.min(1,(bottom-header-7)/(b.b-b.t),innerWidth*0.84/(b.r-b.l));
  if(fit<1){
    starter.defaultStageSize = Math.max(0.2,starter.size*fit);
    setSize(starter.defaultStageSize,starter);
  }
}

const stageBottom = ()=>document.querySelector('.three-footer')?.getBoundingClientRect().top || innerHeight;
const farthestFloor = -12;
function fitBirdStarter(){
  const top = $('top').getBoundingClientRect().bottom, floor = stageBottom()-18;
  const height = Math.max(40,floor-top);
  const y = Math.min(floor,Math.max(top+height*0.84,screenOf(new THREE.Vector3(0,0,0))[1]));
  starter.obj.position.copy(feetAt(innerWidth/2,y));
  setSize(starter.flight.size,starter);
  const box = screenBox(starter);
  const fit = Math.min(1,height*0.72/(box.b-box.t),innerWidth*0.76/(box.r-box.l));
  starter.defaultStageSize = Math.max(0.2,starter.size*fit);
  setSize(starter.defaultStageSize,starter);
}
function birdGround(a,x,y){
  const box = screenBox(a), hw = Math.min(innerWidth*0.45,(box.r-box.l)/2);
  return feetAt(clamp(x,hw+6,innerWidth-hw-6),Math.min(y,stageBottom()-18));
}
function showTargetRing(a,visible){
  a.ring.visible = visible;
  if(!visible) return;
  if(a.goal.y>0){
    a.ring.position.copy(a.goal).add(off(a));
    a.ring.quaternion.copy(camera.quaternion);
  }else{
    a.ring.position.set(a.goal.x,0.1,a.goal.z);
    a.ring.rotation.set(Math.PI/2,0,0);
  }
}
function landBirds(){
  setRoam(null);
  actors.filter(a=>a.on && a.flight && a.obj.position.y>0).forEach(a=>{
    upright(a);
    const [x,y] = screenOf(new THREE.Vector3(a.obj.position.x,0,a.obj.position.z));
    a.goal = birdGround(a,x,y);
    showTargetRing(a,true);
  });
}

// Walk: touch a point and the chosen one turns to it and walks there
const floorPlane = new THREE.Plane(new THREE.Vector3(0,1,0),0), spot = new THREE.Vector3();
// always on the ground: low on the screen is near, higher is farther back
function groundAt(x,y){
  if(robotAge==='4' || robotAge==='5'){
    const {top,bottom} = roverGround();
    x = clamp(x,innerWidth*0.10,innerWidth*0.90);
    y = clamp(y,Math.min(top,bottom-18),bottom);
  }
  aim(x,y);
  const z = ray.ray.intersectPlane(floorPlane,spot) ? clamp(spot.z,farZ,6) : farZ; // stays on the picture's ground
  const t = (z-ray.ray.origin.z)/ray.ray.direction.z;
  const half = Math.max(0,(camera.position.z-z)*0.466*camera.aspect-2);
  return {x:clamp(ray.ray.origin.x+ray.ray.direction.x*t,-half,half), y:0, z};
}
// Flying friends go anywhere on the screen, as high as the top buttons, until they meet another friend
const flies = a=>a.flight || a.name==='eagle' || a.name==='sky' || a.name==='bee';
// where to fly so that the whole friend ends up at (x,y) on the screen, never off it or under the buttons
function airAt(x,y,a,aimAtBody=false){
  const box = screenBox(a), mid = middle(a), n = mid.clone().project(camera), [mx,my] = screenOf(mid);
  const top = $('top').getBoundingClientRect().bottom, bottom = a.flight ? stageBottom() : innerHeight;
  const centerX = aimAtBody ? mx : (box.l+box.r)/2;
  const centerY = aimAtBody ? my : (box.t+box.b)/2;
  const fit = (v,lo,hi)=>lo>hi ? (lo+hi)/2 : clamp(v,lo,hi);
  const tx = fit(x,centerX-box.l,innerWidth+centerX-box.r)+mx-centerX;
  const ty = fit(y,top+centerY-box.t,bottom+centerY-box.b)+my-centerY;
  const to = new THREE.Vector3(tx/innerWidth*2-1, 1-ty/innerHeight*2, n.z).unproject(camera);
  const spot_ = a.obj.position.clone().add(to.sub(mid)); spot_.y = Math.max(0,spot_.y); // the grass is the floor
  return spot_;
}
// the middle part of a friend on the screen: wing tips may pass by each other
function heart(a){
  const b = screenBox(a), x = (b.l+b.r)/2, y = (b.t+b.b)/2;
  return {x, y, w:(b.r-b.l)*0.22, h:(b.b-b.t)*0.32};
}
// the Sky picture has solid things in it: [across, down, size] in parts of the picture (clouds are soft)
const SKY_THINGS = [[.097,.108,.044],[.926,.093,.04],[.733,.079,.044],[.22,.178,.022],[.757,.298,.025],[.076,.562,.026],
  [.938,.477,.021],[.894,.635,.035],[.22,.742,.035],[.613,.174,.031],[.567,.746,.031],[.124,.371,.038]]; // sun, moon, planets, satellites, rocket
function things(){ // where they are on this screen: the picture is centred and covers it
  if(place_!=='space') return [];
  const w = Math.max(innerWidth,innerHeight*1671/941), h = w*941/1671, left = (innerWidth-w)/2, up = (innerHeight-h)/2;
  return SKY_THINGS.map(([x,y,r])=>({x:left+x*w, y:up+y*h, r:r*w}));
}
// what a flyer has just flown into: the middle of another friend, or of the moon and the like
function bumps(a,from,me=heart(a)){
  const closer = it=>Math.hypot(me.x-it.x,me.y-it.y)<Math.hypot(from.x-it.x,from.y-it.y); // only while coming nearer
  const friend = actors.filter(o=>o!==a && o.on).map(heart)
    .find(it=>Math.abs(me.x-it.x)<me.w+it.w && Math.abs(me.y-it.y)<me.h+it.h && closer(it));
  return friend || things().find(it=>Math.hypot(Math.max(0,Math.abs(me.x-it.x)-me.w),Math.max(0,Math.abs(me.y-it.y)-me.h))<it.r && closer(it));
}
// Group or Alone walk: a flyer goes straight on until something is in its way (a friend, the top buttons,
// a side of the screen or the grass), then it turns and flies another way
function glide(a){
  const b = screenBox(a), x = (b.l+b.r)/2, y = (b.t+b.b)/2, hw = (b.r-b.l)/2, hh = (b.b-b.t)/2;
  const x0 = hw, x1 = Math.max(hw,innerWidth-hw), y0 = $('top').getBoundingClientRect().bottom+hh, y1 = Math.max(y0,(a.flight ? stageBottom() : innerHeight)-hh);
  let d = a.dir;
  if(!d){ const t = Math.random()*Math.PI*2; d = a.dir = {x:Math.cos(t), y:-Math.abs(Math.sin(t))}; }
  if(a.away){ // away from the friend it met
    const me = heart(a), it = a.away, k = Math.hypot(me.x-it.x,me.y-it.y) || 1;
    d.x = (me.x-it.x)/k; d.y = (me.y-it.y)/k; a.away = null;
  }
  if((x<=x0+8 && d.x<0) || (x>=x1-8 && d.x>0)) d.x = -d.x;
  if((y<=y0+8 && d.y<0) || ((y>=y1-8 || a.obj.position.y<0.2) && d.y>0)) d.y = -d.y;
  // a little change of course each time, so it visits the whole sky
  const turn_ = Math.atan2(d.y,d.x)+(Math.random()-0.5)*0.7; d.x = Math.cos(turn_); d.y = Math.sin(turn_);
  const far = (v,way,lo,hi)=>way>0.01 ? (hi-v)/way : way<-0.01 ? (lo-v)/way : 1e9;
  let t = Math.min(far(x,d.x,x0,x1), far(y,d.y,y0,y1));
  // look a little way ahead: if that way is blocked, keep turning until there is a clear one
  const me = heart(a), aim_ = Math.atan2(d.y,d.x);
  for(let k=0;k<12;k++){
    const w = aim_+(k%2?-1:1)*Math.ceil(k/2)*0.52, dx_ = Math.cos(w), dy_ = Math.sin(w);
    t = Math.min(far(x,dx_,x0,x1), far(y,dy_,y0,y1));
    d.x = dx_; d.y = dy_;
    if(t>30 && !(a.obj.position.y<0.2 && dy_>0) && !bumps(a,me,{x:me.x+dx_*30,y:me.y+dy_*30,w:me.w,h:me.h})) break;
  }
  t = clamp(t,0,Math.hypot(innerWidth,innerHeight));
  walkTo(x+d.x*t, y+d.y*t, a, true);
  a.pause = 0.05; // no waiting in the air
}
function walkTo(x,y,a=cur,automatic=false){
  if(a.hello){ endHello(a); a.hello = 0; }
  upright(a);
  const starting = !a.goal;
  if(a.drive) a.obj.position.y = 0; else rest(a);
  a.turning = false;
  if(a.flight){
    const top = $('top').getBoundingClientRect().bottom;
    const bottom = stageBottom();
    const grass = Math.min(bottom-32,Math.max(top+32,screenOf(new THREE.Vector3(0,0,farthestFloor))[1]));
    a.goal = !automatic && y>=grass ? birdGround(a,x,y) : airAt(x,y,a,!automatic);
    if(automatic && a.goal.y<0.5 && a.obj.position.y<0.5){
      a.goal = airAt(x,top+(stageBottom()-top)*0.33,a);
    }
  }else{
    a.goal = flies(a) ? airAt(x,y,a) : groundAt(x,y);
  }
  showTargetRing(a,!automatic && !roaming && (a.flight || a.goal.y===0));
  if(starting) footfall(a);
}
function stopWalk(a=cur){
  if(!a.goal) return;
  const head = a.limbs.find(l=>l.userData.limb==='head'), tilt = head && head.rotation.clone();
  a.goal = null; a.ring.visible = false; if(!a.drive) rest(a);
  if(head){ head.rotation.copy(tilt); if(a.name==='robot' || a.name==='night') head.rotation.y = 0; } // stop looking about
}
function rollToGoal(a,dt){
  const p = a.obj.position, dx = a.goal.x-p.x, dz = a.goal.z-p.z;
  const distance = Math.hypot(dx,dz);
  if(distance<0.08){ stopWalk(a); return; }
  const target = Math.atan2(dx,dz), difference = target-a.obj.rotation.y;
  const angle = Math.atan2(Math.sin(difference),Math.cos(difference));
  const turn = clamp(angle,-dt*3.8,dt*3.8);
  a.obj.rotation.y += turn;
  const aligned = Math.abs(angle-turn)<0.12;
  const travel = aligned ? Math.min(distance,a.speed*a.drive.pace*dt) : 0;
  p.x += dx/distance*travel; p.z += dz/distance*travel;
  a.roll(travel/a.size,turn);
  const before = Math.floor(a.stride/Math.PI);
  a.stride += dt*6*a.drive.beat*(a.speed/MEDIUM);
  if(Math.floor(a.stride/Math.PI)!==before) footfall(a);
  place(a);
}
function flyPose(a,dt,airborne){
  a.stride += dt*(airborne ? 11*a.flight.beat : 7)*(a.speed/MEDIUM);
  const walkPhase = a.stride*0.64;
  const beat = Math.sin(a.stride), swing = Math.sin(walkPhase);
  a.inner.rotation.x = airborne ? 0.12+swing*0.09 : 0;
  a.limbs.forEach(l=>{
    const {limb,side} = l.userData;
    // Both wings rotate around local Z. The same roll lifts one wing and lowers the other.
    if(limb==='wing') l.rotation.set(0,0,airborne ? side*beat*0.85 : swing*0.48-side*0.10);
    if(limb==='wing-tip') l.rotation.z = airborne ? side*Math.sin(a.stride-0.64)*0.44 : Math.sin(walkPhase-0.55)*0.30-side*0.08;
    if(limb==='tail') l.rotation.x = airborne ? -swing*0.21 : 0;
    if(limb==='leg') l.rotation.x = airborne ? 0.36 : side*swing*0.34;
    if(limb==='knee') l.rotation.x = airborne ? 0.43+0.14*beat : Math.max(0,side*swing)*0.45;
  });
}
function flyToGoal(a,dt){
  const p = a.obj.position, goal = a.goal;
  const dx = goal.x-p.x, dy = goal.y-p.y, dz = goal.z-p.z, distance = Math.hypot(dx,dy,dz);
  if(distance<0.08){ p.copy(goal); stopWalk(a); place(a); return; }
  const airborne = p.y>0.05 || goal.y>0.05;
  const travel = Math.min(distance,a.speed*a.flight.pace*dt*(airborne?1.38:0.87));
  const x = p.x, y = p.y, z = p.z;
  const from = roaming && airborne && goal.y>0.05 && !a.calm ? heart(a) : null;
  a.calm = Math.max(0,(a.calm||0)-dt);
  p.set(x+dx/distance*travel,y+dy/distance*travel,z+dz/distance*travel);
  const way = airborne ? clamp(dx*0.37,-0.97,0.97) : Math.atan2(dx,dz);
  const difference = way-a.obj.rotation.y;
  a.obj.rotation.y += clamp(Math.atan2(Math.sin(difference),Math.cos(difference)),-dt*2.6,dt*2.6);
  flyPose(a,dt,airborne);
  const other = from && bumps(a,from);
  if(other){
    p.set(x,y,z); stopWalk(a); a.calm = 0.85;
    a.away = other; a.pause = 0.06;
  }
  place(a);
}
function step(a,dt){
  if(a.drive){ rollToGoal(a,dt); return; }
  if(a.flight){ flyToGoal(a,dt); return; }
  const p = a.obj.position, dx = a.goal.x-p.x, dy = a.goal.y-p.y, dz = a.goal.z-p.z, d = Math.hypot(dx,dy,dz);
  if(d<0.1){ stopWalk(a); return; }
  const G = gait(a), m = Math.min(d,a.speed*G.pace*dt); // same speed on every screen
  const before = Math.floor(a.stride/Math.PI);
  a.stride += dt*7*G.beat*(a.speed/MEDIUM); p.x += dx/d*m; p.y += dy/d*m; p.z += dz/d*m;
  const way = Math.atan2(dx,dz); // face and body towards the ring; flyers stay half turned, so their wings show
  a.obj.rotation.set(0,flies(a) ? clamp(way,-0.6,0.6) : way,0);
  const swing = Math.sin(a.stride)*0.5;
  let legs = 0, hands = 0;
  a.limbs.forEach(l=>{
    const kind = l.userData.limb;
    if(kind==='leg'){ const ph = l.userData.phase ?? legs*Math.PI; l.rotation.set((l.userData.restPitch ?? 0)-Math.sin(a.stride+ph)*(G.swing ?? 0.5),0,0); legs++; }
    else if(kind==='arm'){ l.rotation.set(hands ? -swing : swing,0,0); hands++; }
    else if(kind==='tail') l.rotation.set(0,0,swing*0.5);
    else if(kind==='wing') l.rotation.set(0,l.userData.side*swing*1.4,0);
  });
  style(a);
  a.flex?.();
  if(Math.floor(a.stride/Math.PI)!==before) footfall(a);
  place(a);
  a.calm = Math.max(0,(a.calm||0)-dt); // just turned: give it a moment to fly clear
  if(flies(a) && !a.calm){
    const moved = new THREE.Vector3(dx/d*m,dy/d*m,dz/d*m);
    p.sub(moved); const from = heart(a); p.add(moved);
    const other = bumps(a,from);
    if(other){
      p.sub(moved); stopWalk(a); place(a); a.pause = 0.05; a.calm = 0.8;
      if(roaming) a.away = other;
      else if(!a.turning){ // sent by a tap: it turns off to one side
        const me = heart(a), it = other, k = Math.hypot(me.x-it.x,me.y-it.y) || 1, hop = Math.min(innerWidth,innerHeight)*0.25;
        walkTo(me.x+(me.x-it.x)/k*hop, me.y+(me.y-it.y)/k*hop, a); a.turning = true;
      }
    }
  }
}
// friendly sounds, made on the spot: [from, to, start, length] in hertz and seconds
const VOICES = {
  robot:['square',[[520,780,0,.12],[780,1040,.14,.16]]], tin:['square',[[300,300,0,.1],[420,420,.14,.1],[300,600,.28,.18]]],
  tan:['sawtooth',[[140,200,0,.22],[220,160,.24,.26]]], cat:['triangle',[[650,1000,0,.18],[1000,520,.18,.34]]],
  tiger:['sawtooth',[[170,120,0,.3],[130,80,.26,.35]]], sky:['sine',[[660,660,0,.14],[880,880,.13,.14],[1320,1320,.26,.3]]],
  bolt:['sine',[[220,440,0,.14],[440,330,.16,.14],[330,660,.32,.2]]], night:['sawtooth',[[220,160,0,.24],[180,120,.22,.3]]],
  vine:['triangle',[[520,520,0,.14],[660,660,.14,.14],[590,590,.28,.14],[780,780,.42,.24]]],
  eagle:['sawtooth',[[1500,900,0,.18],[1350,700,.22,.34]]],
  bee:['sawtooth',[[210,260,0,.18],[260,200,.18,.18],[220,270,.36,.2]]],
  kitty:['triangle',[[800,1150,0,.16],[1150,650,.16,.3]]],
  guard:['triangle',[[440,660,0,.1],[660,880,.12,.14]]], dino:['sawtooth',[[120,70,0,.3],[90,60,.28,.35]]],
  'dino-age3':['triangle',[[180,120,0,.2],[140,85,.22,.25]]],
  'long-neck-dino':['sine',[[190,155,0,.18],[238,189,.17,.19]]],
  'club-tail-dino':['triangle',[[156,96,0,.16],[104,72,.14,.24]]],
  'three-horn-dino':['sine',[[243,182,0,.14],[304,220,.12,.18]]],
  'plate-back-dino':['sine',[[233,172,0,.14],[294,210,.12,.18]]],
  'trumpet-crest-dino':['sine',[[267,206,0,.14],[328,244,.12,.18]]],
  'sail-back-dino':['sine',[[249,188,0,.14],[310,226,.12,.18]]],
  'duck-bill-dino':['sine',[[305,244,0,.14],[366,282,.12,.18]]],
  'dome-head-dino':['sine',[[280,219,0,.14],[341,257,.12,.18]]],
  'swift-claw-dino':['sine',[[366,305,0,.14],[427,343,.12,.18]]],
  'twin-crest-dino':['sine',[[322,261,0,.14],[383,299,.12,.18]]],
  'horn-brow-dino':['sine',[[237,176,0,.14],[298,214,.12,.18]]],
  'whip-tail-dino':['sine',[[228,167,0,.14],[289,205,.12,.18]]],
  'feather-fan-dino':['sine',[[383,322,0,.14],[444,360,.12,.18]]],
};
let audio = null, soundOn = true;
try{ soundOn = localStorage.getItem('robotSound')!=='off'; }catch(e){}
let out = null; // one loud, safe output: the limiter stops harsh peaks
function output(){
  if(!out){
    out = audio.createDynamicsCompressor(); out.threshold.value = -10; out.ratio.value = 12;
    out.connect(audio.destination);
  }
  return out;
}
function sound(name,notes0,wave0){
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if(!soundOn || demo || !Ctx) return;
  audio = audio || new Ctx(); if(audio.state==='suspended') audio.resume();
  const [wave,notes] = notes0 ? [wave0,notes0] : VOICES[name] || VOICES.robot;
  notes.forEach(([from,to,at,long])=>{
    const t = audio.currentTime+at, o = audio.createOscillator(), v = audio.createGain();
    o.type = wave; o.frequency.setValueAtTime(from,t); o.frequency.exponentialRampToValueAtTime(to,t+long);
    v.gain.setValueAtTime(0.0001,t); v.gain.exponentialRampToValueAtTime(wave==='sine'||wave==='triangle'?0.55:0.25,t+0.02);
    v.gain.exponentialRampToValueAtTime(0.0001,t+long);
    o.connect(v); v.connect(output()); o.start(t); o.stop(t+long+0.02);
  });
}
// Sound has two switches: walking sounds (steps and voices) and background music
let musicOn = true, place_ = 'meadow';
try{ musicOn = localStorage.getItem('robotMusic')!=='off'; }catch(e){}
function soundButtons(){
  $('sound').dataset.on = soundOn || musicOn;
  $('music').setAttribute('aria-pressed',musicOn); $('steps').setAttribute('aria-pressed',soundOn);
  $('sound').querySelector('i').textContent = soundOn||musicOn ? '\u{1F50A}' : '\u{1F507}';
}
$('steps').onclick = ()=>{ soundOn = !soundOn; if(!soundOn) hush(); keep('robotSound',soundOn?'on':'off'); soundButtons(); sound('robot'); };
$('music').onclick = ()=>{ musicOn = !musicOn; keep('robotMusic',musicOn?'on':'off'); soundButtons(); music(); };
// short tunes of our own, one for each place: notes (0 is a rest), seconds per note, tone
const TUNES = {
  meadow:{beat:0.3, wave:'triangle', notes:[523,659,784,659,880,784,659,0,587,698,880,698,784,659,523,0], bass:[131,175,147,196]},
  house: {beat:0.4, wave:'sine', notes:[349,440,523,440,466,392,349,0,392,466,587,466,523,440,349,0], bass:[87,117,98,131]},
  space: {beat:0.55, wave:'sine', notes:[440,0,659,880,0,784,659,0,554,0,740,988,0,880,740,0], bass:[110,82,92,82]},
};
let bus = null, nextNote = 0, noteNo = 0;
function tone(freq,at,long,wave,loud){
  const o = audio.createOscillator(), v = audio.createGain();
  o.type = wave; o.frequency.value = freq;
  v.gain.setValueAtTime(0.0001,at); v.gain.exponentialRampToValueAtTime(loud,at+0.03); v.gain.exponentialRampToValueAtTime(0.0001,at+long);
  o.connect(v); v.connect(bus); o.start(at); o.stop(at+long+0.02);
}
function music(){
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if(!musicOn || document.hidden || !Ctx){ if(bus){ bus.disconnect(); bus = null; } return; }
  audio = audio || new Ctx(); if(audio.state==='suspended') audio.resume();
  if(!bus){ bus = audio.createGain(); bus.gain.value = 1; bus.connect(output()); nextNote = audio.currentTime+0.05; }
  const tune = TUNES[place_] || TUNES.meadow;
  if(nextNote<audio.currentTime) nextNote = audio.currentTime+0.05;
  while(nextNote<audio.currentTime+0.5){ // soft, so that steps and voices stay clear
    const f = tune.notes[noteNo%tune.notes.length];
    if(f) tone(f,nextNote,tune.beat*1.4,tune.wave,0.07);
    if(noteNo%4===0) tone(tune.bass[Math.floor(noteNo/4)%tune.bass.length],nextNote,tune.beat*3.6,'sine',0.09);
    nextNote += tune.beat; noteNo++;
  }
}
let started = false; // a browser only allows sound after a touch
addEventListener('pointerdown',()=>{ if(!started){ started = true; setInterval(music,200); } music(); },true);
document.addEventListener('visibilitychange',()=>{ if(started) music(); });
soundButtons();
// every character walks in its own way: pace (how fast), beat (how quick the feet go),
// the sound of each step, and what it says [pitch, speaking speed, words]
const GAITS = {
  robot:{pace:1, beat:1, step:['square',[[240,160,0,.07],[320,320,.08,.05]]], say:[1.2,1,['Beep beep! Here I go!','Left, right, left, right!']]},
  tin:  {pace:0.75, beat:1.3, step:['square',[[1400,1100,0,.03],[900,700,.07,.03],[1700,1300,.13,.03]]], say:[1.6,1.1,['Clink, clank, clink!','Wind me up and watch me go!']]},
  tan:  {pace:0.65, beat:0.6, step:['sine',[[120,45,0,.3]]], say:[0.3,0.8,['Stomp! Stomp!','Big robot coming through!']]},
  cat:  {pace:1.35, beat:1.7, step:['triangle',[[900,600,0,.05]]], say:[2,1.1,['Meow! Meow!','Purr, I am coming!']]},
  tiger:{pace:1.5, beat:0.8, step:['sawtooth',[[170,70,0,.16],[120,60,.14,.12]]], say:[0.5,0.9,['Roar! Watch me jump!','Grrrr! Here I come!']]},
  sky:  {pace:1.25, beat:0.7, step:['sine',[[500,1400,0,.3]]], say:[1.8,1.05,['Whee! I am flying!','Look at my rainbow wings!']]},
  bolt: {pace:0.9, beat:0.8, step:['sine',[[150,700,0,.14],[700,300,.14,.1]]], say:[1.5,1.15,['Boing, boing, boing!','Wind power, go!']]},
  night:{pace:0.7, beat:0.7, step:['triangle',[[240,150,0,.08],[190,120,.16,.08]]], say:[0.7,0.8,['Night tiger on the prowl!','Soft paws, quiet steps.']]},
  vine: {pace:1.1, beat:1.2, step:['triangle',[[520,780,0,.07],[780,1040,.09,.07]]], say:[1.4,1,['Hop, skip, jump!','La la la, off to the garden!']]},
  eagle:{pace:1.4, beat:0.6, step:['sine',[[700,180,0,.22],[600,150,.24,.2]]], say:[0.9,0.95,['Screee! Watch me soar!','Big wings, here I come!']]},
  bee:  {pace:1.3, beat:1.4, step:['sawtooth',[[230,260,0,.08],[260,220,.08,.08],[220,250,.16,.08]]], say:[1.7,1,['Buzz, buzz! Here I fly!','I love the flowers!']]},
  kitty:{pace:1.2, beat:1.5, step:['sine',[[1500,1900,0,.05],[1900,1500,.08,.05]]], say:[1.6,1,['Mew, mew!','Purr, purr, play with me!']]},
  guard:{pace:1.15, beat:1, step:['square',[[660,660,0,.04],[990,990,.06,.04]]], say:[0.9,1,['Gold Guard on the way!','Ready to help!']]},
  dino: {pace:0.8, beat:0.75, step:['sawtooth',[[80,40,0,.32],[55,35,.1,.24]]], say:[0.6,0.85,['Raaar! Dino Bot is here!','Big feet, stomp, stomp!']]},
  'dino-age3': {pace:0.84, beat:0.79, step:['triangle',[[108,55,0,.23],[152,76,.07,.16]]], say:[0.83,0.9,['Hello, I am Dino Bot!','Watch my tail sway when I stomp!']]},
  'long-neck-dino': {pace:0.82, beat:0.72, swing:0.32, step:['sine',[[131,74,0,.18]]], say:[1.1,0.9,['Hello! I am Long Neck Dino.','Look how high I can reach!']]},
  'club-tail-dino': {pace:0.67, beat:0.91, swing:0.29, step:['triangle',[[104,54,0,.19],[82,53,.08,.12]]], say:[0.86,0.88,['Hello! I am Club Tail Dino.','Watch my little tail wiggle!']]},
  'three-horn-dino': {pace:0.76, beat:0.82, swing:0.3, step:['triangle',[[118,72,0,.16]]], say:[0.95,0.91,['Hello! I am Three Horn Dino.','Look at my three horns!']]},
  'plate-back-dino': {pace:0.71, beat:0.86, swing:0.27, step:['triangle',[[108,79,0,.16]]], say:[0.89,0.91,['Hello! I am Plate Back Dino.','My plates shine when I turn.']]},
  'trumpet-crest-dino': {pace:0.88, beat:0.83, swing:0.35, step:['triangle',[[142,97,0,.16]]], say:[1.08,0.91,['Hello! I am Trumpet Crest Dino.','Can you see the crest on my head?']]},
  'sail-back-dino': {pace:0.84, beat:0.74, swing:0.32, step:['triangle',[[124,65,0,.16]]], say:[0.87,0.91,['Hello! I am Sail Back Dino.','My tall sail sways when I turn!']]},
  'duck-bill-dino': {pace:0.8, beat:0.9, swing:0.31, step:['triangle',[[180,101,0,.16]]], say:[0.99,0.91,['Hello! I am Duck Bill Dino.','See my wide bill?']]},
  'dome-head-dino': {pace:0.9, beat:1.01, swing:0.36, step:['triangle',[[155,114,0,.16]]], say:[1.11,0.91,['Hello! I am Dome Head Dino.','My head has a round dome!']]},
  'swift-claw-dino': {pace:1.12, beat:1.13, swing:0.38, step:['triangle',[[241,174,0,.16]]], say:[1.19,0.91,['Hello! I am Swift Claw Dino.','I take quick little steps!']]},
  'twin-crest-dino': {pace:0.99, beat:0.96, swing:0.34, step:['triangle',[[197,123,0,.16]]], say:[1.05,0.91,['Hello! I am Twin Crest Dino.','Can you count the two crests on my head?']]},
  'horn-brow-dino': {pace:0.86, beat:0.84, swing:0.32, step:['triangle',[[112,62,0,.16]]], say:[0.84,0.91,['Hello! I am Horn Brow Dino.','Look for a little horn over each eye.']]},
  'whip-tail-dino': {pace:0.7, beat:0.67, swing:0.25, step:['triangle',[[103,61,0,.16]]], say:[0.94,0.91,['Hello! I am Whip Tail Dino.','I have a very long tail.']]},
  'feather-fan-dino': {pace:1.02, beat:1.08, swing:0.36, step:['triangle',[[258,143,0,.16]]], say:[1.16,0.91,['Hello! I am Feather Fan Dino.','My tail opens like a little fan!']]},
};
const gait = a=>a.drive || GAITS[a.name] || GAITS.robot;
let lastStep = 0, lastWords = 0, stepper = null, stepUntil = 0, lastStepper = -1;
function hush(){ if(window.speechSynthesis) speechSynthesis.cancel(); }
addEventListener('pagehide',hush);
// a friend speaks while the child carries or turns it. Walking has no words, only the sound of the steps
function speak(a){
  const now = performance.now();
  if(roaming || !soundOn || demo || !window.speechSynthesis || speechSynthesis.speaking || now-lastWords<2500) return;
  lastWords = now;
  const [pitch,rate,words] = gait(a).say;
  a.line = ((a.line??-1)+1)%words.length;
  const u = new SpeechSynthesisUtterance(words[a.line]);
  u.lang = 'en-US'; u.pitch = pitch; u.rate = rate; u.volume = 1;
  speechSynthesis.speak(u);
}
// walkers take turns: one friend's steps are heard for a short while, then the next one's
function hisTurn(a,now){
  if(!a.goal) return true; // carried or turned by the child
  if(!stepper || !stepper.goal || !stepper.on || now>stepUntil){
    for(let k=1;k<=actors.length;k++){
      const i = (lastStepper+k)%actors.length;
      if(actors[i].on && actors[i].goal){ lastStepper = i; stepper = actors[i]; break; }
    }
    stepUntil = now+1800;
  }
  return a===stepper;
}
function birdChirp(a){
  const pitch = 540+a.flight.beat*225;
  sound(a.name,[[pitch,pitch*1.25,0,0.095],[pitch*1.12,pitch*0.85,0.13,0.14]],'sine');
}
function footfall(a){
  if(a.flight){ if(!roaming) birdChirp(a); return; }
  const now = performance.now();
  if(!hisTurn(a,now) || now-lastStep<130) return;
  lastStep = now; const [wave,notes] = gait(a).step; sound(a.name,notes,wave);
}
// while the child carries, turns or bends a character
function moving(a){
  const now = performance.now();
  if(now-(a.moved||0)<450) return;
  a.moved = now; footfall(a); if(!a.flight) speak(a);
}
// the body's own movement, on top of legs and arms
function style(a){
  const s = Math.sin(a.stride), up = Math.abs(s), body = a.inner;
  const arms = a.limbs.filter(l=>l.userData.limb==='arm'), head = a.limbs.find(l=>l.userData.limb==='head');
  if(a.name==='robot'){ arms.forEach((h,i)=>h.rotation.x = (i?-1:1)*s*0.9); if(head) head.rotation.y = s*0.25; return; }
  body.rotation.set(0,0,0); body.position.y = up*0.18;
  if(a.name==='tin'){ body.rotation.z = s*0.16; arms.forEach(h=>h.rotation.x *= 0.3); }         // waddle
  if(a.name==='tan'){ body.position.y = up*up*0.55; body.rotation.z = s*0.07; }                  // stomp
  if(a.name==='kitty'){ body.position.y = up*0.45; body.rotation.x = s*0.05; }                  // trot
  if(a.name==='cat'){ body.position.y = up*0.5; body.rotation.x = s*0.06; }                      // trot
  if(a.name==='tiger'){ body.position.y = up*2.2; body.rotation.x = -Math.cos(a.stride)*Math.sign(s)*0.28;
    arms.forEach(h=>h.rotation.x = -up*1.6); }                                                   // pounce
  if(a.name==='sky'){ body.position.y = s*0.4; body.rotation.x = 0.4;                             // fly
    arms.forEach((h,i)=>h.rotation.set(-0.3,0,(i?1:-1)*(1.2+s*0.2)));
    a.limbs.forEach(l=>{ if(l.userData.limb==='leg') l.rotation.x = 0.35+s*0.1; }); }
  if(a.name==='bolt'){ body.position.y = up*1.5; body.rotation.z = s*0.2; arms.forEach((h,i)=>h.rotation.z = (i?1:-1)*up*0.9); } // bounce
  if(a.name==='night'){ body.position.y = -0.15+up*0.12; body.rotation.x = 0.2; if(head) head.rotation.y = Math.sin(a.stride/2)*0.5; } // prowl
  if(a.name==='eagle'){ body.position.y = s*0.5; body.rotation.x = 0.3;                          // soar on big wings
    a.limbs.forEach(l=>{ const k = l.userData.limb; if(k==='wing') l.rotation.set(0,l.userData.side*s*0.35,l.userData.side*s*0.5);
      else if(k==='leg') l.rotation.x = 0.4+s*0.1; }); }
  if(a.name==='bee'){ body.position.y = s*0.3; body.rotation.x = 0.2;                            // buzz
    a.limbs.forEach(l=>{ if(l.userData.limb==='wing') l.rotation.set(0,l.userData.side*Math.sin(a.stride*2)*0.7,l.userData.side*Math.sin(a.stride*2)*0.2); }); }
  if(a.name==='guard'){ body.position.y = up*0.35; body.rotation.x = 0.12; arms.forEach(h=>h.rotation.x *= 1.6); } // run
  if(a.name==='dino' || a.name==='dino-age3'){ body.position.y = up*up*0.45; body.rotation.z = s*0.08; arms.forEach(h=>h.rotation.x *= 0.6); } // stomp
  if(Object.hasOwn(DinoFriends,a.name)){
    body.position.y = up*0.14;
    if(head) head.rotation.x = s*0.12;
    const neck = a.limbs.find(l=>l.userData.limb==='neck');
    if(neck) neck.rotation.x = -s*0.055;
    const tail = a.limbs.find(l=>l.userData.limb==='tail');
    tail.rotation.set(0,s*0.23,0);
  }
  if(a.name==='vine'){ body.position.y = up*1.1; body.rotation.y = s*0.25; arms.forEach((h,i)=>h.rotation.z = (i?1:-1)*(0.6+up*0.8)); } // skip
}

// little stars and hearts that pop out
function stars(a){
  const [x,y] = screenOf(middle(a));
  for(let i=0;i<8;i++){
    const e = document.createElement('span'); e.className = 'pop'; e.textContent = ['\u2B50','\u2728','\u{1F49B}','\u{1F31F}'][i%4];
    const way = i*Math.PI/4;
    e.style.left = x+'px'; e.style.top = y+'px';
    e.style.setProperty('--x',Math.cos(way)*110+'px'); e.style.setProperty('--y',Math.sin(way)*110+'px');
    document.body.append(e); setTimeout(()=>e.remove(),900);
  }
}
// hello: a hop and a wave; every second time a jump all the way round
function sayHello(a){
  stopWalk(a);
  if(a.drive || a.flight){ footfall(a); stars(a); return; }
  if(a.hello) endHello(a); else rest(a);
  a.hello = 1.4; a.hellos = (a.hellos||0)+1; a.from = a.hellos%2 ? null : a.obj.rotation.y;
  sound(a.name); stars(a);
}
function endHello(a){ if(a.from!=null){ a.obj.rotation.y = a.from; a.from = null; place(a); } rest(a); }
function greet(a,dt){
  a.hello = Math.max(0,a.hello-dt);
  if(!a.hello){ endHello(a); return; }
  const k = 1-a.hello/1.4, hands = a.limbs.filter(l=>l.userData.limb==='arm');
  const lift = Math.sin(k*Math.PI), shake = Math.sin(k*Math.PI*8);
  if(a.inner) a.inner.position.y = Math.abs(Math.sin(k*Math.PI*2))*(a.from!=null?2:0.9);
  if(a.from!=null){ a.obj.rotation.y = a.from+k*Math.PI*2; }
  if(hands[1]) hands[1].rotation.z = lift*(2+shake*0.35);
  else { // the cat waves a front paw and its tail
    a.limbs.filter(l=>l.userData.limb==='leg')[1].rotation.x = -lift*(1.1+shake*0.25);
  }
  a.limbs.filter(l=>l.userData.limb==='tail').forEach(t=>t.rotation.z = shake*0.4*lift);
  a.flex?.();
}

// friends: 3D models from friends.js that live on the same land
const startSize = ()=>innerWidth<600 ? 0.4 : 0.55; // smaller on a phone, so they all fit
function friend(name, model=FRIENDS[name]()){
  const obj = new THREE.Group();
  obj.add(model.inner); scene.add(obj);
  const actor = {name, obj, ...model, size:startSize(), speed:MEDIUM, on:false, goal:null, stride:0, hello:0,
    blob:newBlob(), ring:newRing()};
  obj.visible = actor.blob.visible = false;
  actors.push(actor);
  return actor;
}
Object.keys(FRIENDS).filter(name=>!Object.hasOwn(DinoFriends,name) && !Object.hasOwn(RoverFriends,name) && !Object.hasOwn(BirdFriends.models,name)).forEach(name=>friend(name));
// colours: body (head, chest, hips, feet), joints, and the other parts. Colour 0 is the character's own
const ZONES = ['body','joints','parts'];
const palette = [null,'#c81418','#2f8cff','#39c46a','#ff9f1c','#b45cff','#ff6fb5','#ffffff'];
function initPaint(a){
  a.pick = {body:0, joints:0, parts:0};
  a.own = new Map(ZONES.flatMap(z=>a.zones[z]).map(m=>[m,m.color.getHex()]));
}
actors.forEach(initPaint);
function setColour(a,zone,i){
  a.pick[zone] = i;
  a.setPaint?.(zone,palette[i]);
  a.zones[zone].forEach(m=>palette[i] ? m.color.set(palette[i]) : m.color.setHex(a.own.get(m)));
  if(a===cur) buttons();
}
function buttons(){ // the row shows the chosen one's colours and speed
  ZONES.forEach(z=>$('c'+z).querySelector('.sw').style.background = '#'+cur.zones[z][0].color.getHexString());
  // the tab says which speed is on, and keeps saying it
  const word = PACES[SPEEDS.indexOf(cur.speed)] || 'Medium';
  $('pace').querySelector('strong').textContent = word;
  $('pace').dataset.step = word;
  $('pace').setAttribute('aria-label','Speed: '+word+'. Tap to change');
}
ZONES.forEach(z=>$('c'+z).onclick = ()=>{
  let i = (cur.pick[z]+1)%palette.length;
  const m = cur.zones[z][0];
  if(i && new THREE.Color(palette[i]).getHex()===cur.own.get(m)) i = (i+1)%palette.length; // skip a tap that changes nothing
  setColour(cur,z,i);
});
// walk speed: each tap goes Slow, Medium, Normal, Fast, then Slow again
$('pace').onclick = ()=>{
  cur.speed = SPEEDS[(SPEEDS.indexOf(cur.speed)+1)%SPEEDS.length]; if(roaming==='all') sameSpeed(); buttons();
};
function select(a){ if(roaming==='alone' && a!==cur) stopWalk(cur); cur = a; buttons(); }
const byName = n=>actors.find(a=>a.name===n);
function friendFromShelf(name){
  const existing = byName(name);
  if(existing) return existing;
  const actor = friend(name);
  initPaint(actor);
  return actor;
}
// Reset: everyone on the land stands in their own space, in rows, not touching
function feetAt(x,y){
  aim(x,y);
  const z = ray.ray.intersectPlane(floorPlane,spot) ? clamp(spot.z,farthestFloor,7) : farthestFloor;
  const t = (z-ray.ray.origin.z)/ray.ray.direction.z;
  return new THREE.Vector3(ray.ray.origin.x+ray.ray.direction.x*t,0,z);
}
function arrange(){
  stopDemo(); setRoam(null); setPicked(false);
  const all = actors.filter(a=>a.on); if(!all.length) return;
  // every row stands on the ground, between the far grass and the front of the screen
  const rows = Math.min(all.length>9 && innerHeight>innerWidth ? 4 : 3,Math.ceil(all.length/Math.max(1,Math.floor(innerWidth/150))));
  const per = Math.ceil(all.length/rows);
  const footer = (robotAge==='3' || robotAge==='4' || robotAge==='5') && document.querySelector('.three-footer');
  const bottom = footer?.getBoundingClientRect?.().top || innerHeight;
  const front = Math.min(innerHeight*0.92,bottom-25);
  const back = Math.min(front-35,innerHeight*(rows>3 ? 0.55 : 0.64));
  const farthestFeet = footer ? Math.min(front-24,Math.max(back,screenOf(new THREE.Vector3(0,0,farthestFloor))[1]+1)) : back;
  const rowH = rows>1 ? (front-farthestFeet)/(rows-1) : innerHeight*0.4;
  all.forEach((a,i)=>{
    const row = Math.floor(i/per), inRow = Math.min(per,all.length-row*per), cell = innerWidth/inRow;
    const x = cell*(i-row*per+0.5), y = front-row*rowH;
    stopWalk(a); rest(a); a.hello = 0; a.obj.rotation.set(0,a.turned||0,0);
    // fit each one into its own space: measure, shrink, and measure again
    a.size = startSize();
    for(let k=0;k<4;k++){
      a.obj.position.copy(feetAt(x,y)); place(a);
      const b = screenBox(a), fit = Math.min(cell*0.8/(b.r-b.l), rowH*0.86/(b.b-b.t));
      if(fit>=1) break;
      a.size = Math.max(0.1,a.size*fit*0.98);
    }
  });
}
$('reset').onclick = arrange;
// All: every friend that is not on the land yet comes at once, and each stands in its own place
$('all').onclick = ()=>{
  stopDemo(); closeMenus();
  const coming = roster.map(friendName).filter(name=>!actors.some(a=>a.name===name && a.on));
  coming.slice(0,Math.max(0,MOST-actors.filter(a=>a.on).length)).forEach(name=>{
    const a = friendFromShelf(name);
    a.on = a.obj.visible = a.blob.visible = true;
  });
  marks(); arrange(); select(cur.on ? cur : starter);
  actors.forEach(a=>{ if(a.on && !a.drive && !a.flight){ a.hello = 1.4; a.from = null; } }); // everyone waves, with one cheer
  sound('vine');
};
// Remove: the chosen one goes home to the top row; the next one is marked, so the child sees who is chosen now
$('remove').onclick = ()=>{
  stopDemo(); closeMenus();
  if(!cur.on) return;
  leave(cur);
  if(cur.on) setPicked(true); else setRoam(null);
};
function marks(){ actors.forEach(a=>$('pick-'+a.name).setAttribute('aria-pressed',actors.some(o=>o.name===a.name && o.on))); }
// Clone: one more of the chosen friend, as many as the land can take
const MOST = 20; // more than this would make a phone slow
function copyOf(src){
  if(src.cloneModel){
    const a = friend(src.name,src.cloneModel());
    Object.assign(a,{clone:true,size:src.size,speed:src.speed,on:true});
    initPaint(a);
    ZONES.forEach(z=>setColour(a,z,src.pick[z]));
    a.obj.visible = a.blob.visible = true;
    return a;
  }
  const obj = src.obj.clone(true), from = [], to = [], mats = new Map();
  src.obj.traverse(o=>from.push(o)); obj.traverse(o=>to.push(o));
  const twin = o=>to[from.indexOf(o)];
  to.forEach((o,i)=>{
    o.userData = from[i].userData; // joints keep their places
    if(o.material){ if(!mats.has(o.material)) mats.set(o.material,o.material.clone()); o.material = mats.get(o.material); }
  });
  const zones = {}, own = new Map();
  ZONES.forEach(z=>zones[z] = src.zones[z].map(m=>{ const n = mats.get(m) || m; own.set(n,src.own.get(m)); return n; }));
  const a = {name:src.name, clone:true, mats, obj, inner:src.inner && twin(src.inner), limbs:src.limbs.map(twin), spinner:src.spinner && twin(src.spinner),
    mid:src.mid, turned:src.turned, flex:src.flex, flight:src.flight, zones, own, pick:{...src.pick}, size:src.size, speed:src.speed, on:true, goal:null, stride:0, hello:0,
    blob:newBlob(), ring:newRing()};
  scene.add(obj); obj.visible = a.blob.visible = true; rest(a);
  actors.push(a); return a;
}
// the freest place on the land (or in the air) for a new one, as near its twin as can be
function freeSpot(src,a){
  const others = actors.filter(o=>o.on && o!==a).map(heart), near = heart(src), high = flies(src) && src.obj.position.y>0.5;
  const top = $('top').getBoundingClientRect().bottom;
  let best = null, score = -1e9;
  for(const fy of high ? [0.15,0.4,0.65,0.85] : [0.66,0.78,0.9]) for(let i=0;i<7;i++){
    const x = innerWidth*(0.08+i*0.14), y = high ? top+(innerHeight-top)*fy : Math.max(top+40,innerHeight*fy);
    const gap = Math.min(...others.map(o=>Math.hypot(o.x-x,o.y-(high?y:y-o.h*2))));
    const s = Math.min(gap,160)-Math.hypot(near.x-x,near.y-y)*0.1;
    if(s>score){ score = s; best = [x,y]; }
  }
  return {x:best[0], y:best[1], high};
}
$('clone').onclick = ()=>{
  stopDemo(); closeMenus();
  if(!cur.on || actors.filter(a=>a.on).length>=MOST) return;
  const src = cur, a = copyOf(src), at = freeSpot(src,a);
  a.obj.rotation.set(0,a.turned||0,0); place(a);
  a.obj.position.copy(at.high ? airAt(at.x,at.y,a) : groundAt(at.x,at.y)); place(a);
  select(a); setPicked(true); marks(); sayHello(a);
};
function enter(a,x,y){
  stopWalk(a); rest(a); if(roaming==='all'){ a.speed = cur.speed; } a.on = true; a.obj.visible = a.blob.visible = true;
  a.obj.rotation.set(0,a.turned||0,0); a.obj.position.copy(groundAt(x,y)); place(a);
  select(a); setPicked(true); marks(); sayHello(a);
}
function leave(a){
  stopWalk(a); rest(a);
  if(a!==hero){ a.size = startSize(); ZONES.forEach(z=>setColour(a,z,0)); a.speed = MEDIUM; } a.on = false; a.hello = 0; a.obj.visible = a.blob.visible = false;
  if(a===cur){ setPicked(false); const next = actors.find(o=>o.on); if(next) select(next); }
  if(a.clone){
    scene.remove(a.obj,a.blob,a.ring);
    a.mats?.forEach(m=>m.dispose());
    a.disposeModel?.();
    if(a.disposeModel){
      a.blob.material.map.dispose();
      a.blob.material.dispose();
      a.ring.geometry.dispose();
      a.ring.material.dispose();
    }
    actors.splice(actors.indexOf(a),1);
    if(cur===a) select(starter);
  }
  marks();
}
// letting go anywhere on the top buttons sends a friend home
function overRow(x,y){ return y<$('top').getBoundingClientRect().bottom+6; }

// drag a thumbnail down onto the land (or just tap it)
friendButtons.forEach(btn=>{
  // The first of this kind on the land, or else the original waiting in the row.
  const name = friendName(btn);
  const mine = ()=>actors.find(o=>o.name===name && o.on) || friendFromShelf(name);
  let from = null, ghost = null;
  const done = ()=>{ if(ghost) ghost.remove(); ghost = from = null; };
  btn.onpointerdown = e=>{
    if(from || btn.hidden) return;
    closeMenus(); tipOff(); from = {id:e.pointerId, x:e.clientX, y:e.clientY}; btn.setPointerCapture(e.pointerId);
  };
  btn.onpointermove = e=>{
    if(!from || e.pointerId!==from.id) return;
    if(!ghost){
      if(Math.hypot(e.clientX-from.x,e.clientY-from.y)<=10) return;
      ghost = btn.firstElementChild.cloneNode(); ghost.id = 'ghost'; document.body.append(ghost);
    }
    ghost.style.left = e.clientX+'px'; ghost.style.top = e.clientY+'px';
  };
  btn.onpointerup = e=>{
    if(!from || e.pointerId!==from.id) return;
    const dragged = !!ghost, x = e.clientX, y = e.clientY, a = mine();
    done();
    if(dragged){ if(!overRow(x,y)){ enter(a,x,y); if(flies(a) && y<innerHeight*0.6){ a.obj.position.copy(airAt(x,y,a)); place(a); } } }
    else if(a.on){ select(a); setPicked(true); sayHello(a); }
    else {
      const i = roster.indexOf(btn);
      if (i<0) return;
      const x = [0.5,0.18,0.82,0.3,0.72,0.1,0.9,0.4,0.62,0.7,0.26,0.58,0.06,0.34][i] ?? (i+1)/(roster.length+1);
      const y = [0.86,0.85,0.85,0.95,0.95,0.93,0.93,0.82,0.82,0.86,0.66,0.93,0.82,0.95][i] ?? 0.86;
      enter(a,innerWidth*x,innerHeight*y);
    }
  };
  btn.onpointercancel = done;
  btn.onclick = e=>{ // keyboard activation
    if(btn.hidden || e.detail) return;
    const a = mine();
    if(a.on) leave(a); else enter(a,innerWidth/2,innerHeight*0.86);
  };
});

let ageRequest = 0, danceAllowed = true;
const danceButton = $('dance'), danceTip = $('how-dance');
const danceLabel = danceButton.getAttribute('aria-label');
friendShelf.addEventListener('robot-age-change',async event=>{
  const request = ++ageRequest;
  const age = event.detail;
  danceAllowed = age!=='3' && age!=='5';
  danceButton.hidden = danceButton.disabled = age==='3';
  danceTip.hidden = age==='3';
  if(!danceAllowed && dance){ setDance(0); walkButton(); }
  if (age==='3' && !byName('dino-age3')){
    friendShelf.setAttribute('aria-busy','true');
    try {
      await DinoBotAge3.load();
    } catch (error) {
      if(request===ageRequest){
        friendShelf.removeAttribute('aria-busy');
        $('tip').textContent = 'Dino Bot could not load. Open Update, then reopen this page.';
        $('tip').hidden = false;
      }
      console.error(error);
      return;
    }
    if(request!==ageRequest) return;
    initPaint(friend('dino-age3',DinoBotAge3.create()));
  }
  friendShelf.removeAttribute('aria-busy');
  if (age===robotAge) return;
  if(dance){ setDance(0); walkButton(); }
  const wasInitial = robotAge===undefined;
  robotAge = age;
  const ageFriends = friendButtons.filter(button=>button.dataset.robotAge===robotAge);
  roster = ageFriends.length ? ageFriends : originalRoster;
  for (const button of friendButtons) button.hidden = !roster.includes(button);
  starter = friendFromShelf(friendName(roster[0]));
  if (!wasInitial || starter!==hero) resetRound();
  const roverRoom = robotAge==='4', birdRoom = robotAge==='5';
  const groupName = {'2':'Robots','3':'Dino-Bots','4':'Rowers','5':'Bird-Bots'}[robotAge] || 'Friends';
  const groupButton = $('all');
  groupButton.querySelector('span').textContent = groupName;
  groupButton.setAttribute('aria-label','All '+groupName);
  $('how-all').textContent = '\u{1F465} Tap All '+groupName+' to bring everyone into the play area at once.';
  danceButton.querySelector('b').textContent = birdRoom ? 'Land' : roverRoom ? 'Search' : 'Dance';
  danceButton.querySelector('strong').hidden = birdRoom;
  danceButton.setAttribute('aria-label',birdRoom ? 'Land all Bird-Bots' : roverRoom ? 'Search: tap for a different rover movement' : danceLabel);
  if(birdRoom) danceButton.removeAttribute('aria-pressed');
  else danceButton.setAttribute('aria-pressed',!!dance);
  $('how-fly').hidden = roverRoom;
  $('mars').hidden = !roverRoom;
  ageHelp.forEach(([item, original])=>{
    item.textContent = (birdRoom ? item.dataset.birdHelp : roverRoom ? item.dataset.roverHelp : null) || original;
  });
  words.textContent = roomTips();
  showScene();
  walkButton();
});

function wheel(angle){
  const c = middle();
  cur.obj.rotateOnWorldAxis(camera.getWorldDirection(facing).negate(),angle);
  cur.obj.position.copy(c.sub(off())); place();
}

// Alone walk: the chosen one walks about. Group walk: everyone does. a third tap stops
let roaming = null; // null, 'alone' or 'all'
function sameSpeed(){ actors.forEach(a=>{ a.speed = cur.speed; }); } // a group walks at one speed
// one tab for walking. It says what is on now: Walk (nothing), Alone walk, Group walk, or Stop while dancing
let shownWalk = null;
function walkButton(){
  const mode = dance ? 'dance' : roaming || 'off';
  const roverRoom = robotAge==='4', birdRoom = robotAge==='5';
  const display = robotAge+':'+mode;
  if(display===shownWalk) return;
  shownWalk = display;
  const b = $('walkmode');
  b.dataset.mode = mode;
  b.setAttribute('aria-pressed',!!roaming);
  const icon = birdRoom ? '\u2708' : roverRoom ? '\u25B6' : '\u{1F6B6}';
  b.querySelector('i').textContent = {off:icon, alone:icon, all:'\u{1F46A}', dance:'\u{1F6D1}'}[mode];
  const label = birdRoom ? {off:'Fly',alone:'Fly One',all:'Fly All',dance:'Stop'}
    : roverRoom ? {off:'Move',alone:'Move One',all:'Move All',dance:'Stop'}
    : {off:'Walk',alone:'Alone walk',all:'Group walk',dance:'Stop'};
  b.querySelector('b').textContent = label[mode];
  const access = birdRoom ? {off:'Fly one Bird-Bot',alone:'Fly all Bird-Bots',all:'Stop all Bird-Bots',dance:'Stop'}
    : roverRoom ? {off:'Move one rover',alone:'Move all rovers',all:'Stop all rovers',dance:'Stop search'}
    : {off:'Start Alone walk',alone:'Alone walk is on: tap for Group walk',all:'Group walk is on: tap to stop',dance:'Stop dancing'};
  b.setAttribute('aria-label',access[mode]);
}
// Dance: each tap of the tab gives the next dance, round and round; the walk tab says Stop and ends the dancing
const DANCES = ['Hands up','Wave','Kicks','Head','Bow','Twist','Slide','Jump'];
const ROVER_DANCES = ['Scan','Signal','Turn','Sweep','Look up','Tilt','Survey','Full turn'];
let dance = 0, beatTime = 0; // 0: nobody is dancing, 1 to 8: the dance in DANCES
function setDance(n){
  if((n && !danceAllowed) || (!n && !dance)) return;
  dance = n; beatTime = 0;
  actors.forEach(a=>{ a.turnWait = a.turning = undefined; if(a.on) rest(a); });
  danceButton.dataset.move = dance;
  danceButton.setAttribute('aria-pressed',!!dance);
  danceButton.querySelector('strong').textContent = (robotAge==='4' ? ROVER_DANCES : DANCES)[dance-1] || 'Off';
}
// one friend's pose at this moment of the dance. s goes -1..1 with the beat, up goes 0..1
function danceStep(a,t){
  const s = Math.sin(t), up = Math.abs(s), body = a.inner;
  const all = kind=>a.limbs.filter(l=>l.userData.limb===kind);
  const arms = all('arm'), legs = all('leg'), head = all('head')[0];
  const side = l=>Math.sign(l.position.x)||1;
  const four = !arms.length; // four-footed friends dance with their front paws
  const hands = four ? legs.slice(0,2) : arms, feet = four ? legs.slice(2) : legs;
  rest(a);
  // raise a hand: out to the side and up for arms, forward and up for paws
  const lift = (h,v,swing=0)=>four ? h.rotation.set(-v*0.6,0,swing*0.4) : h.rotation.set(swing,0,side(h)*v);
  if(dance===1){ hands.forEach(h=>lift(h,2.0+0.5*s*side(h))); body.position.y = up*0.6; if(head) head.rotation.z = s*0.18; }
  if(dance===2){ hands.forEach(h=>lift(h,2.2+0.6*s*side(h),Math.cos(t)*0.3)); body.rotation.z = s*0.16; if(head) head.rotation.z = -s*0.22; }
  if(dance===3){ feet.forEach((f,i)=>{ const v = Math.max(0,(i?-1:1)*s); f.rotation.set(-v*1.1,0,side(f)*v*0.35); });
    hands.forEach((h,i)=>lift(h,0.9,(i?1:-1)*s*0.8)); body.position.y = up*0.35; }
  if(dance===4){ if(head) head.rotation.set(Math.sin(t*2)*0.2,s*0.8,Math.cos(t)*0.15); hands.forEach(h=>lift(h,0.7+0.35*s)); body.rotation.y = s*0.12; body.position.y = up*0.2; }
  if(dance===5){ const down = (1-Math.cos(t*0.6))/2; body.rotation.x = down*0.65; hands.forEach(h=>lift(h,0.5+down*1.1,down*0.6));
    if(head) head.rotation.x = down*0.3; }
  if(dance===6){ body.rotation.y = s*0.9; hands.forEach(h=>lift(h,1.35,-s*side(h)*0.5)); feet.forEach(f=>f.rotation.y = -s*0.4); body.position.y = up*0.15; }
  if(dance===7){ body.position.x = s*1.3; body.rotation.z = -s*0.12; feet.forEach(f=>f.rotation.z = side(f)*(0.12+up*0.3));
    hands.forEach(h=>lift(h,1.1+side(h)*s*0.8)); }
  if(dance===8){ body.position.y = up*2.2; body.rotation.y = (t%(Math.PI*4))/(Math.PI*4)*Math.PI*2; hands.forEach(h=>lift(h,up*2.4));
    feet.forEach(f=>f.rotation.z = side(f)*up*0.45); }
  all('wing').forEach(w=>w.rotation.set(0,w.userData.side*Math.sin(t*2)*0.35,w.userData.side*s*0.4));
  all('tail').forEach(w=>w.rotation.set(0,Math.sin(t*2)*0.5,0));
}
// in the middle of any dance a friend suddenly turns all the way round, each at its own random moment
const TURN_TIME = 1.1; // seconds for one full turn
function fullTurn(a,dt){
  if(a.turning===undefined){
    a.turnWait = (a.turnWait ?? 0.8+Math.random()*4) - dt;
    if(a.turnWait>0) return;
    a.turning = 0; a.turnWay = Math.random()<0.5 ? -1 : 1;
  }
  a.turning += dt/TURN_TIME;
  if(a.turning>=1){ a.turning = undefined; a.turnWait = 2+Math.random()*5; return; }
  a.inner.rotation.y += a.turnWay*Math.PI*2*(1-Math.cos(a.turning*Math.PI))/2; // gentle start and finish
}
function roverDance(a,t){
  const swing = Math.sin(t), before = a.inner.rotation.y;
  const turns = [0,0,0.62,0.26,0,0.14,0.78,Math.PI];
  a.inner.rotation.y = turns[dance-1]*swing;
  a.roll(0,a.inner.rotation.y-before);
  a.limbs.forEach((part,i)=>{
    const {vertical,horizontal,limits,turnLimits} = part.userData.control;
    const axis = dance%2 ? horizontal || vertical : vertical || horizontal;
    const range = axis===vertical ? limits : turnLimits;
    const phase = Math.sin(t*(dance===4 ? 2 : 1)+i*0.46);
    part.rotation[axis] = range ? clamp(phase*0.38,...range) : phase*0.68;
  });
}
function playDance(dt){
  if(!dance || demo) return;
  beatTime += dt;
  actors.forEach((a,i)=>{
    if(!a.on || a.goal || a.hello || (a===cur && (pinch || (drag && drag.moved)))) return; // not while the child holds it
    const time = beatTime*4.2*clamp(a.speed/MEDIUM,0.6,1.8);
    if(a.drive){ roverDance(a,time); return; }
    danceStep(a,time);
    fullTurn(a,dt);
  });
}
function setRoam(mode){
  setDance(0); // walking, Stop, Reset and New end a dance
  if(mode!==roaming){ hush(); stepper = null; lastStepper = -1; }
  roaming = mode; if(mode==='all') sameSpeed();
  actors.forEach(a=>{ a.pause = mode && (a.drive || a.flight) ? 0 : undefined; stopWalk(a); });
  if(mode) setPicked(false);
  walkButton(); buttons();
}
danceButton.onclick = ()=>{
  stopDemo(); closeMenus();
  if(robotAge==='5'){ landBirds(); return; }
  if(!danceAllowed) return;
  if(!actors.some(a=>a.on)) return;
  const next = dance%DANCES.length+1; // after the last dance comes the first again
  setRoam(null); setPicked(false); setDance(next); walkButton();
  sound('sky');
};
// each tap: Alone walk, then Group walk, then stop. While dancing, a tap stops the dance
$('walkmode').onclick = ()=>{
  stopDemo(); closeMenus();
  setRoam(dance ? null : !roaming ? 'alone' : roaming==='alone' ? 'all' : null);
};
function roam(a,dt){
  if(!roaming || (roaming==='alone' && a!==cur) || !a.on || a.goal || a.hello || demo) return;
  if((picked && a===cur) || (drag && a===cur) || pinch) return; // it waits while the child holds it
  a.pause = (a.pause ?? Math.random())-dt;
  if(a.pause>0) return;
  a.pause = 0.4+Math.random()*1.6;
  if(!flies(a)){ walkTo(innerWidth*(0.08+Math.random()*0.84), innerHeight*(0.62+Math.random()*0.32), a); return; }
  glide(a);
}
// the rectangle round the chosen one: pull a corner to resize, touch outside to set
const frame = $('frame');
function setPicked(on){ picked = on; active = performance.now(); if(!on) frame.hidden = true; }
// the rectangle goes away by itself after 3 seconds with no touch (size and turn stay as set)
let active = 0; const holding = new Set();
const busy = e=>{ active = performance.now(); if(e.type==='pointerdown') holding.add(e.pointerId); else if(e.type!=='pointermove' && e.type!=='wheel') holding.delete(e.pointerId); };
['pointerdown','pointerup','pointercancel','wheel'].forEach(n=>addEventListener(n,busy,true));
addEventListener('pointermove',e=>{ if(holding.has(e.pointerId)) busy(e); },true); // a resting mouse is not a touch
addEventListener('blur',()=>holding.clear());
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
  if(picked && !holding.size && performance.now()-active>3000) setPicked(false);
  frame.hidden = !(picked && cur.on && !demo) || document.body.classList.contains('full');
  if(frame.hidden) return;
  const box = screenBox(cur), in_ = (v,size)=>clamp(v,22,size-22); // corners stay where a finger can reach them
  const l = in_(box.l,innerWidth), r = in_(box.r,innerWidth), top = $('top').getBoundingClientRect().bottom+22,
    t = clamp(box.t,top,innerHeight-60), b = clamp(box.b,t+44,innerHeight-22);
  Object.assign(frame.style,{left:l+'px', top:t+'px', width:(r-l)+'px', height:(b-t)+'px'});
}
frame.querySelectorAll('i').forEach(h=>{
  let grip = null;
  h.onpointerdown = e=>{
    const {l,t,r,b} = screenBox(cur), x = (l+r)/2, y = (t+b)/2;
    stopWalk(); if(cur.hello){ endHello(cur); cur.hello = 0; } h.setPointerCapture(e.pointerId);
    grip = {id:e.pointerId, x, y, from:Math.max(20,Math.hypot(e.clientX-x,e.clientY-y)), size:cur.size,
      angle:Math.atan2(e.clientY-y,e.clientX-x)};
  };
  h.onpointermove = e=>{
    if(!grip || e.pointerId!==grip.id) return;
    const dx = e.clientX-grip.x, dy = e.clientY-grip.y;
    if(!h.classList.contains('spin')){ setSize(grip.size*Math.hypot(dx,dy)/grip.from); return; }
    // turn like a wheel, following the finger round the middle
    const angle = Math.atan2(dy,dx), by = angle-grip.angle;
    grip.angle = angle; moving(cur); wheel(-Math.atan2(Math.sin(by),Math.cos(by)));
  };
  h.onpointerup = h.onpointercancel = ()=>grip = null;
});

// background: meadow (first choice), house, or a picture from this device
const SCENES = {meadow:'assets/meadow.webp', house:'assets/background.png', space:'../assets/space-sky.jpg', mars:'assets/mars-surface.webp'};
let farZ = -9; // how far back the robot can walk on this picture
function setBg(src){ document.body.style.backgroundImage = `url("${src}")`; }
function keep(key,value){ try{ value===null ? localStorage.removeItem(key) : localStorage.setItem(key,value); }catch(e){} }
function scenePick(name){
  place_ = name==='mars' ? 'space' : name; setBg(SCENES[name]); farZ = name==='mars' ? -12 : name==='meadow' ? -9 : -2;
  Object.keys(SCENES).forEach(n=>$(n).setAttribute('aria-pressed',n===name));
}
function ownPicture(src){
  place_ = 'meadow'; setBg(src); farZ = -2;
  Object.keys(SCENES).forEach(n=>$(n).setAttribute('aria-pressed',false));
}
function read(key){ try{ return localStorage.getItem(key); }catch(e){ return null; } }

// my pictures: saved inside the app (they stay through updates) and listed in the Background menu
const sceneKey = ()=>robotAge==='4' ? 'robotRoverScene' : 'robotScene';
const defaultScene = ()=>robotAge==='4' ? 'mars' : 'meadow';
let pictures = [], chosen = null; // pictures: [{id, src}]
const vault = new Promise(done=>{
  try{
    const open = indexedDB.open('sana-pictures',1);
    open.onupgradeneeded = ()=>open.result.createObjectStore('pictures',{keyPath:'id'});
    open.onsuccess = ()=>done(open.result); open.onerror = ()=>done(null);
  }catch(e){ done(null); }
});
async function store(mode,work){ // false: this device would not save it
  const db = await vault; if(!db) return false;
  return new Promise(done=>{
    try{
      const t = db.transaction('pictures',mode), r = work(t.objectStore('pictures'));
      t.oncomplete = ()=>done(r.result===undefined ? true : r.result); t.onerror = t.onabort = ()=>done(false);
    }catch(e){ done(false); }
  });
}
function mark(){
  document.querySelectorAll('#mine .pic').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.id===chosen));
}
function usePicture(p){ chosen = p.id; ownPicture(p.src); mark(); keep(sceneKey(),'pic:'+p.id); }
function listPictures(){
  $('mine').textContent = '';
  pictures.forEach((p,n)=>{
    const item = document.createElement('div'), pick = document.createElement('button'), bin = document.createElement('button'), img = document.createElement('img');
    pick.className = 'pic'; pick.dataset.id = p.id; pick.setAttribute('aria-label','My picture '+(n+1));
    img.src = p.src; img.alt = ''; pick.append(img);
    bin.className = 'bin'; bin.textContent = '\u2715'; bin.setAttribute('aria-label','Delete my picture '+(n+1));
    pick.onclick = ()=>{ usePicture(p); closeMenus(); };
    bin.onclick = async ()=>{
      if(!confirm('Delete this picture?')) return;
      await store('readwrite',s=>s.delete(p.id));
      pictures = pictures.filter(o=>o!==p); listPictures();
      if(chosen===p.id){ chosen = null; scenePick(defaultScene()); keep(sceneKey(),null); }
    };
    item.append(pick,bin); $('mine').append(item);
  });
  mark();
}
async function addPicture(src,key=sceneKey()){
  const p = {id:Date.now(), src};
  const saved = await store('readwrite',s=>s.put(p));
  pictures.push(p); listPictures();
  if(key===sceneKey()) usePicture(p); else keep(key,'pic:'+p.id);
  if(!saved) alert('This device could not save the picture. It stays only until you close the app.');
}

function showScene(){
  const kept = read(sceneKey());
  const picture = pictures.find(p=>'pic:'+p.id===kept);
  if(picture){ usePicture(picture); return; }
  chosen = null;
  scenePick(Object.hasOwn(SCENES,kept) && (kept!=='mars' || robotAge==='4') ? kept : defaultScene());
  mark();
}
showScene();
(async()=>{
  pictures = await store('readonly',s=>s.getAll()) || [];
  listPictures();
  const old = read('robotBg'); // the one picture an earlier version kept
  if(old){
    keep('robotBg',null);
    await addPicture(old,'robotScene');
    return;
  }
  showScene();
})();
Object.keys(SCENES).forEach(n=>$(n).onclick = ()=>{ chosen = null; scenePick(n); mark(); keep(sceneKey(),n); closeMenus(); });
$('file').onchange = e=>{
  const f = e.target.files[0]; if(!f) return;
  const r = new FileReader();
  // made smaller first, so that it takes little room
  r.onload = ()=>{
    const img = new Image();
    img.onload = async ()=>{
      const k = Math.min(1,1600/Math.max(img.width,img.height)), c = document.createElement('canvas');
      c.width = img.width*k; c.height = img.height*k; c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      await addPicture(c.toDataURL('image/jpeg',0.82)); closeMenus();
    };
    img.src = r.result;
  };
  r.readAsDataURL(f); e.target.value = '';
};

function resize(){
  renderer.setSize(innerWidth,innerHeight);
  camera.aspect = innerWidth/innerHeight;
  camera.position.set(0,6,Math.max(17.5,10/camera.aspect));
  camera.lookAt(0,5,0); camera.updateProjectionMatrix();
  if(starter.name==='dino-age3' && starter.size===starter.defaultStageSize){
    starter.defaultStageSize = dinoStageSize();
    setSize(starter.defaultStageSize,starter);
  }
  if(starter.drive && starter.size===starter.defaultStageSize && starter.on) fitRoverStarter();
  if(starter.flight && starter.size===starter.defaultStageSize && starter.on) fitBirdStarter();
}
addEventListener('resize',resize); resize(); place(); marks(); buttons();

let last = 0;
renderer.setAnimationLoop(t=>{
  const dt = Math.min(0.1,(t-last)/1000); last = t;
  actors.forEach(a=>{ if(a.goal) step(a,dt); else if(a.hello) greet(a,dt); else roam(a,dt); });
  actors.forEach(a=>{
    if(a.spinner) a.spinner.rotation.z += dt*(a.goal?9:2);
    if(!a.on || a.drive || a.flight) return;
    // breathing, and tails that sway
    a.phase = a.phase ?? Math.random()*6;
    a.flap = (a.flap||0)+dt*(a.name==='bee'?14:4)*(a.speed/MEDIUM); // resting wings beat at the chosen speed too
    a.obj.scale.y = a.size*(1+Math.sin(t*0.0025+a.phase)*0.012);
    if(!a.goal && !a.hello) a.limbs.forEach(l=>{ if(l.userData.limb==='tail' && !(drag && drag.limb===l)) l.rotation.y = Math.sin(t*0.002+a.phase)*0.3; });
    if(a.on && !a.goal) a.limbs.forEach(l=>{ if(l.userData.limb==='wing') l.rotation.y = l.userData.side*Math.sin(a.flap||0)*0.25; });
  });
  playDance(dt);
  if(demo) playDemo(dt);
  drawFrame();
  const k = S(39)*(1+Math.sin(t*0.005)*0.1); core.scale.set(k,k,S(18));
  walkButton();
  if(bus) bus.gain.value = actors.some(a=>a.on && a.goal) ? 0.35 : 1; // the steps come through
  $('remove').disabled = !cur.on;
  $('clone').disabled = !cur.on || actors.filter(a=>a.on).length>=MOST;
  // a flyer resting up in the air keeps beating its wings
  actors.forEach(a=>{ if(a.on && !a.flight && flies(a) && !a.goal && !a.hello && !demo && a.obj.position.y>0.5){
    const beat = Math.sin(a.flap||0)*0.3;
    a.limbs.forEach(l=>{ if(l.userData.limb==='wing') l.rotation.set(0,l.userData.side*beat,0); }); } });
  renderer.render(scene,camera);
});
