// 3D Aqua Pool: everyone moves on their own. Touch one and drag: only that one follows the finger.
// Touch plain water: all the others dash to the shore. Touch again: they gather at the finger. And so on,
// turn by turn. After a little wait they go back to their own ways.
// Pinch a friend to change its size.
(()=>{
const T = THREE, PI = Math.PI, IW = 1344, IH = 756; // the pool picture: all places are measured on it
const TANK_RISE = 0.55, SCHOOL_RISE = 0.28;
const canvas = document.getElementById('pool-canvas'), backdrop = document.getElementById('scene');
let age = document.body.dataset.aquaAge;
let liveFood = age==='4', aquarium = age==='3' || liveFood, empty = age==='5', frameId;
// A fixed canvas lets the shared controls mount before the Three.js scene is built.
const renderer = new T.WebGLRenderer({canvas,antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
if(T.SRGBColorSpace && 'outputColorSpace' in renderer) renderer.outputColorSpace = T.SRGBColorSpace; else renderer.outputEncoding = T.sRGBEncoding;
const scene = new T.Scene(), camera = new T.OrthographicCamera(-1,1,1,-1,1,3000);
camera.position.z = 1500;
const ambient = new T.HemisphereLight('#ffffff','#5f8f9a',.66);
const edgeLight = new T.DirectionalLight('#c3eaff',0);
edgeLight.position.set(-.6,.7,-.85);
scene.add(ambient,edgeLight);
const sun = new T.DirectionalLight('#fff6df',.50);
scene.add(sun);
function setWaterLighting(){
  ambient.intensity=liveFood ? .57 : .66;
  edgeLight.intensity=liveFood ? .17 : 0;
  sun.intensity=liveFood ? .79 : .50;
  if(liveFood) sun.position.set(-.55,1,.65);
  else sun.position.set(-.4,.7,1);
  renderer.toneMapping=liveFood ? T.ACESFilmicToneMapping : T.NoToneMapping;
  renderer.toneMappingExposure=liveFood ? 1.14 : 1;
}
setWaterLighting();
// real shadows on the pool floor for the finely made friends
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
const high = new T.DirectionalLight('#fff6df',0.14); high.position.set(160,320,1000); high.castShadow = !aquarium; scene.add(high);
Object.assign(high.shadow.camera,{left:-800,right:800,top:800,bottom:-800,near:100,far:2000});
high.shadow.mapSize.setScalar(Math.min(screen.width,screen.height)<700?1024:2048); high.shadow.radius = 4;
const floor = new T.Mesh(new T.PlaneGeometry(1700,1700),new T.ShadowMaterial({color:'#06323a',opacity:0.34,depthWrite:false}));
floor.position.z = -260; floor.receiveShadow = true; floor.visible = !aquarium; scene.add(floor);

let pondReady = false;
const water = new T.Mesh(new T.PlaneGeometry(IW,IH), new T.MeshBasicMaterial({color:'#4fb3bd'}));
water.position.z = -400; water.visible = !aquarium; scene.add(water);
function loadPondTexture(source) {
  new T.TextureLoader().load(source, texture => {
    texture.encoding = T.sRGBEncoding;
    water.material.map = texture;
    water.material.color.set('#fff');
    water.material.needsUpdate = true;
    pondReady = true;
  }, undefined, ()=>{ pondReady = true; });
}
// WebGL cannot read a sibling image under file://. A local script can supply the same image as a data URL.
if (location.protocol === 'file:') {
  const portableTexture = document.createElement('script');
  portableTexture.src = 'assets/pond-file.js';
  portableTexture.onload = () => {
    loadPondTexture(window.SaNaPondFile);
    delete window.SaNaPondFile;
  };
  portableTexture.onerror = ()=>{ pondReady = true; };
  document.head.append(portableTexture);
} else {
  loadPondTexture('assets/pool.webp');
}

// the screen shows the picture edge to edge; on an upright screen the pool is turned to fill it
let turn = 0, seen = {w:IW,h:IH}, viewScale = 1, guardLayoutDirty = false;
const bar = document.getElementById('top');
function fit(){
  if(empty) return;
  const full = document.body.classList.contains('full'), top = full ? 0 : bar.offsetHeight;
  const footer = !full && aquarium ? document.querySelector('.three-footer')?.offsetHeight || 0 : 0;
  const stageW = innerWidth, stageH = Math.max(100,innerHeight-top-footer);
  backdrop.style.top = top+'px'; backdrop.style.bottom = footer+'px';
  if(!aquarium) AquaTank.hide(backdrop);
  const wet = aquarium ? AquaTank.layout(stageW,stageH,top,backdrop,liveFood)
    : {x:0,y:0,width:stageW,height:stageH};
  const w = wet.width, h = wet.height;
  renderer.setSize(w,h);
  Object.assign(canvas.style,{left:wet.x+'px',top:top+wet.y+'px',width:w+'px',height:h+'px'});
  turn = !aquarium && h>w ? PI/2 : 0;
  const pw = turn?IH:IW, ph = turn?IW:IH;
  const k = aquarium ? Math.min(w/1350,h/500) : Math.max(w/pw,h/ph);
  const vw = w/k, vh = h/k;
  camera.left = -vw/2; camera.right = vw/2; camera.top = vh/2; camera.bottom = -vh/2;
  camera.up.set(-Math.sin(turn),Math.cos(turn),0); camera.lookAt(0,0,0); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  seen = turn ? {w:vh,h:vw} : {w:vw,h:vh};
  viewScale = k;
  guardLayoutDirty = true;
}
addEventListener('resize',fit); fit();
const stageObserver = new ResizeObserver(fit);
stageObserver.observe(bar);
const footer = document.querySelector('.three-footer');
if(footer) stageObserver.observe(footer);
// where swimmers may go: inside the rocks, and on the screen
const room = ()=>aquarium ? {x:seen.w/2-112,y:seen.h/2-81}
  : {x:Math.min(IW/2-120,seen.w/2-45),y:Math.min(IH/2-85,seen.h/2-45)};
const inside = (x,y)=>{ const r = room(); return [Math.max(-r.x,Math.min(r.x,x)), Math.max(-r.y,Math.min(r.y,y))]; };
const somewhere = ()=>{ const r = room(); return [(Math.random()*2-1)*r.x, (Math.random()*2-1)*r.y]; };
// a place well away from where the finger was
const away = (x,y)=>[1,2,3,4].map(somewhere).sort((a,b)=>Math.hypot(b[0]-x,b[1]-y)-Math.hypot(a[0]-x,a[1]-y))[0];
// the shore: right out at the rocks, but still on the screen
const shore = ()=>aquarium ? {x:seen.w/2-103,y:seen.h/2-68}
  : {x:Math.min(IW/2-55,seen.w/2-32),y:Math.min(IH/2-50,seen.h/2-32)};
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
function tankStart(i,count){
  const cols = seen.w/seen.h>2.4 ? 7 : 5, rows = Math.ceil(count/cols);
  const row = Math.floor(i/cols), col = i%cols;
  const x = ((col+0.50+((row%2)-0.5)*0.35)/cols)*1.85-0.925;
  const y = 0.88-((row+0.46+Math.sin(i*2.4)*0.13)/rows)*1.76;
  const heading = (i+row)%2 ? PI+0.09 : -0.08;
  return [x,y,heading];
}
const all = [], groups = new Map();
let duckMum;
function showSwimmers(){
  if(!groups.has(age)){
    const group = makeSwimmers(aquarium,liveFood);
    group.forEach((s,i)=>{
      s.layer = s.kind==='star'?-330+i*8:s.kind==='snail'?-250+i*8:-150+i*12;
      s.shade = new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:shadeTex,transparent:true,depthWrite:false}));
      if(s.world) s.ringRadius = 105;
      else {
        s.obj.rotation.order = 'ZXY';
        const bounds = new T.Box3().setFromObject(s.obj), {x,y,z} = bounds.max;
        if(aquarium){
          const half = bounds.getSize(new T.Vector3()).multiplyScalar(0.5);
          const center = bounds.getCenter(new T.Vector3());
          s.swimBody = {length:half.x,thickness:half.y,height:half.z,centerX:center.x,centerZ:center.z};
          const [body,...parts] = s.obj.children[0].children;
          s.outlineParts = [body,...parts.filter(o=>o.userData.base || o.children.some(part=>part.userData.base))];
        }
        s.ringRadius = Math.hypot(Math.max(x,-bounds.min.x),Math.max(y,-bounds.min.y),Math.max(z,-bounds.min.z))*1.08;
      }
    });
    groups.set(age,group);
  }
  all.push(...groups.get(age));
  all.forEach(s=>scene.add(s.obj,s.shade));
  duckMum = all.find(s=>s.name==='duck');
  makeSwimmers.setCount(all.length);
  restart();
}

// rings on the water
const rings = [];
const grains = [], bubbles = [];
const grainGeometry = new T.IcosahedronGeometry(1,0);
const grainColours = [['#f07f5e','#ffad83'],['#a6ce6b','#c5e590'],['#ffc76a','#ffe393']]
  .map(pair=>pair.map(color=>new T.MeshBasicMaterial({color})));
const bubbleShape = new T.RingGeometry(0.77,1,16);
const bubbleSurface = new T.MeshBasicMaterial({color:'#9ce2f1',transparent:true,opacity:0.48,depthWrite:false});
const sand = (() => {
  const image = document.createElement('canvas'); image.width = 320; image.height = 35;
  const g = image.getContext('2d'), shade = g.createLinearGradient(0,0,0,image.height);
  shade.addColorStop(0,'#e8cc9500'); shade.addColorStop(0.34,'#d7b57dd0'); shade.addColorStop(1,'#be9b68d9');
  g.fillStyle = shade; g.fillRect(0,0,image.width,image.height);
  let seed = 41;
  const random = ()=> (seed=(seed*48271)%2147483647)/2147483647;
  for(let i=0;i<1400;i++){
    const x=random()*320, y=random()*30+5;
    g.fillStyle = ['#f4dcb688','#a9875b78','#eed0a090','#fff2cbb0'][i%4];
    g.fillRect(x,y,1+random()*2,1+random());
  }
  const fade = g.createLinearGradient(0,0,image.width,0);
  fade.addColorStop(0,'#ffffff00'); fade.addColorStop(0.13,'#fff');
  fade.addColorStop(0.87,'#fff'); fade.addColorStop(1,'#ffffff00');
  g.globalCompositeOperation = 'destination-in'; g.fillStyle = fade; g.fillRect(0,0,320,35);
  const map = new T.CanvasTexture(image); map.encoding = T.sRGBEncoding;
  const mesh = new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  mesh.visible = false; scene.add(mesh); return mesh;
})();
let nextBubble = 0, eaten = 0;
const feeding = new Map();
const jawPreviewDuration = 1.42;
// The mouth opens, pauses, draws in food, swallows, and then closes.
const biteTiming = {open:.38,pull:.62,lips:1.24,swallow:1.61,close:1.80,closed:2.22,leave:2.46};
const intakePoint = new T.Vector3();
const biteEase = t => t*t*(3-2*t);
let feedingChanged = false, previousEligible = new Set();
const canFeed = s => !s.finger && !s.guard && !s.departure && !s.jawPulse && !(schoolTouch && s.flee?.finger===schoolTouch);
const slotX = batch => (batch.anchor-0.5)*seen.w;
function removeGrain(index){
  const [grain] = grains.splice(index,1);
  grain.batch.grains.delete(grain);
  scene.remove(grain.mesh);
}
function clearFeeding(){
  for(let i=grains.length-1;i>=0;i--) removeGrain(i);
  all.forEach(s=>{ s.food = null; s.bite = null; s.mouthOpen = 0; s.jawPulse = 0; s.gulp = 0; s.meal = null; s.departure = null; });
  feeding.clear();
  feedingChanged = false;
  previousEligible.clear();
  eaten = 0;
  AquaTank.reset();
}
function feedAt(clientX,colour,slot,count){
  stopSchool();
  feedingChanged = true;
  let batch = feeding.get(slot);
  if(!batch){
    const view = box();
    batch = {anchor:(clientX-view.left)/view.width,pending:0,grains:new Set(),school:[],fed:new Set()};
    feeding.set(slot,batch);
  }
  batch.pending += count;
  return (dropX,index)=>{
    if(!aquarium || feeding.get(slot)!==batch) return;
    batch.pending--;
    if(grains.length>=(liveFood ? 27 : 138)){
      // Refill the fullest slot first so a quick sequence of drops leaves food at every slot.
      const fullest = [...feeding.values()].reduce((a,b)=>a.grains.size>=b.grains.size ? a : b);
      let replace = grains.findIndex(grain=>grain.batch===fullest && !grain.eater);
      if(replace<0) replace = grains.findIndex(grain=>!grain.eater);
      if(replace>=0) removeGrain(replace);
    }
    const [entryX] = toPool({clientX:dropX,clientY:box().top});
    const piece = liveFood ? AquaLiveFood.make(colour) : null;
    const creature = piece && colour!==2 ? piece : null;
    const mesh = piece?.mesh || new T.Mesh(grainGeometry,grainColours[colour][index%2]);
    mesh.position.set(entryX,seen.h/2-2,94+index);
    if(piece){
      mesh.scale.setScalar(colour===0 ? 1.34 : colour===1 ? 1.55 : 1.18);
      mesh.rotation.x = Math.PI/2;
    }else{
      const radius = 1.5+index%3*0.15;
      mesh.scale.set(radius,radius*0.83,radius*0.89);
    }
    scene.add(mesh);
    const spread = liveFood ? (index%4-1.5)*58 : (index%9-4)*30;
    const currentX = Math.max(-seen.w/2+68,Math.min(seen.w/2-68,slotX(batch)+spread));
    const grain = {mesh,piece,creature,colour,age:0,fall:liveFood && colour!==2 ? 108 : 50+index%6*11,phase:index*2.1,currentX,swimDepth:.31+(index%4)*.14,
      bottomOffset:75+index%4*11,owner:null,batch,eater:null};
    grains.push(grain);
    batch.grains.add(grain);
    if(index===0){ ripple(entryX,seen.h/2-4,0.24); bloop(); }
  };
}

// Partition from left to right only when a slot opens, runs out, or the
// number of available swimmers changes. Each active slot gets its own group.
function shareFeeding(){
  for(const [slot,batch] of feeding){
    if(batch.pending || batch.grains.size) continue;
    feeding.delete(slot);
    feedingChanged = true;
  }
  const eligible = all.filter(canFeed);
  if(!feedingChanged && eligible.length===previousEligible.size && eligible.every(s=>previousEligible.has(s))) return;
  feedingChanged = false;
  previousEligible = new Set(eligible);
  all.forEach(s=>{ s.meal = null; });
  const batches = [...feeding.values()].sort((a,b)=>a.anchor-b.anchor);
  eligible.sort((a,b)=>a.x-b.x);
  batches.forEach((batch,i)=>{
    const start = Math.round(i*eligible.length/batches.length);
    const end = Math.round((i+1)*eligible.length/batches.length);
    batch.school = eligible.slice(start,end);
    if(liveFood){
      const x = slotX(batch);
      // Nearby, unfed swimmers get the first turns. Limiting the group to a
      // serving keeps the others out of the way of the visible catches.
      batch.school.sort((a,b)=>Number(batch.fed.has(a))-Number(batch.fed.has(b)) || Math.abs(a.x-x)-Math.abs(b.x-x));
      batch.school = batch.school.slice(0,4);
    }
    batch.school.forEach(s=>{ s.meal = batch; });
  });
}

function reserveGrains(batch){
  const owners = new Set(), spare = [];
  for(const grain of batch.grains){
    if(grain.owner && (grain.owner.meal!==batch || !canFeed(grain.owner))) grain.owner = null;
    if(grain.eater) continue;
    if(grain.owner) owners.add(grain.owner);
    else spare.push(grain);
  }
  if(!spare.length) return;
  const waiting = batch.school.filter(s=>!s.bite && !owners.has(s))
    .sort((a,b)=>Number(batch.fed.has(a))-Number(batch.fed.has(b)));
  for(const s of waiting){
    if(!spare.length) break;
    let closest = 0, best = Infinity;
    spare.forEach(({mesh:{position}},i)=>{
      const distance = (s.x-position.x)**2+(s.y-position.y)**2;
      if(distance<best){ closest = i; best = distance; }
    });
    spare.splice(closest,1)[0].owner = s;
  }
}
function showJawPreview(s,dt){
  if(!s.jawPulse) return 0;
  s.jawPulse = Math.max(0,s.jawPulse-dt);
  const elapsed = jawPreviewDuration-s.jawPulse;
  return Math.min(1,elapsed/.19,s.jawPulse/.31);
}
function poseLiveBite(s,dt){
  const bite = s.bite;
  // A new interaction can interrupt a catch while the food is still outside.
  // Once it reaches the lips, let that swallow finish.
  if(bite.time<biteTiming.lips && !canFeed(s)){
    bite.grain.eater = null;
    s.bite = null;
    return;
  }
  const time = bite.time+=dt;
  const open = Math.min(1,time/biteTiming.open);
  const close = Math.max(0,(biteTiming.closed-time)/(biteTiming.closed-biteTiming.close));
  s.mouthOpen = biteEase(Math.min(open,close));
  s.gulp = Math.max(0,Math.min(1,(time-biteTiming.swallow+.12)/.51));
}
function moveLiveBite(s){
  const bite = s.bite, {grain,time} = bite;
  const {frame,entrance,throat} = s.intake;
  const mesh = grain.mesh;
  if(time<biteTiming.pull){
    if(grain.creature){
      // A living piece can still wriggle near the open mouth before the pull.
      const drift = Math.sin(PI*time/biteTiming.pull)*4;
      mesh.position.copy(bite.start);
      mesh.position.x += Math.sin(grain.phase+time*8)*drift;
      mesh.position.y += Math.cos(grain.phase+time*7)*drift;
    }
    return;
  }
  if(time<biteTiming.lips){
    const t = (time-biteTiming.pull)/(biteTiming.lips-biteTiming.pull);
    frame.localToWorld(intakePoint.copy(entrance));
    mesh.position.lerpVectors(bite.start,intakePoint,t*t);
  }else if(!bite.swallowed){
    const t = Math.min(1,(time-biteTiming.lips)/(biteTiming.swallow-biteTiming.lips));
    frame.localToWorld(intakePoint.copy(entrance).lerp(throat,biteEase(t)));
    mesh.position.copy(intakePoint);
    // Keep the entire piece visible outside. It contracts only past the lips.
    mesh.scale.copy(bite.scale).multiplyScalar(1-.90*t);
    if(t===1){
      removeGrain(grains.indexOf(grain));
      grain.batch.fed.add(s);
      bite.swallowed = true;
      eaten++;
    }
  }
  if(time>=biteTiming.leave){
    s.bite = null;
    s.gulp = 0;
    if(!s.finger && !s.guard && !(schoolTouch && s.flee?.finger===schoolTouch)){
      s.departure = {to:away(s.x,s.y),remaining:3.8,passing:true};
      s.flee = null;
    }
  }
}
function canTakeLiveFood(s,grain,nx,ny){
  if(grain.age<.42) return false;
  const {frame,entrance} = s.intake;
  frame.localToWorld(intakePoint.copy(entrance));
  const {x,y} = grain.mesh.position;
  const dx = x-intakePoint.x, dy = y-intakePoint.y;
  // Match the projected opening and require the food to be ahead of the head.
  const forward = (x-s.x)*nx+(y-s.y)*ny;
  return Math.hypot(dx,dy)<53+12*s.size && forward>s.len*s.size*.28;
}
function updateFeeding(dt){
  for(let i=grains.length-1;i>=0;i--){
    const g=grains[i], p=g.mesh.position;
    g.age+=dt;
    if(!g.eater){
      if(g.creature && g.age>.45){
        const beat = g.phase+g.age*(g.colour===0 ? 5.2 : 3.2);
        const depth = (.5-g.swimDepth)*seen.h+Math.sin(beat)*28;
        p.y += Math.max(-118,Math.min(73,(depth-p.y)*1.25))*dt;
        p.x += ((g.currentX-p.x)*.76+Math.cos(beat*.68)*53)*dt;
      }else{
        p.y = Math.max(-seen.h/2+g.bottomOffset,p.y-g.fall*dt);
        p.x += ((g.currentX-p.x)*.85+Math.sin(g.phase+g.age*3)*12)*dt;
      }
    }
    if(g.piece){
      g.piece.animate(g.age+g.phase);
      g.mesh.rotation.z = Math.sin(g.phase+g.age*2)*(g.creature ? .38 : .68);
    }else g.mesh.rotation.z+=dt*(1+g.phase*0.15);
    if(g.age>20 && (!liveFood || !g.eater)) removeGrain(i);
  }
  shareFeeding();
  for(const batch of feeding.values()) reserveGrains(batch);
  all.forEach(s=>{
    s.food = null;
    s.mouthOpen = showJawPreview(s,dt);
    if(liveFood && s.bite){ poseLiveBite(s,dt); return; }
    if(!canFeed(s)){
      if(s.bite) s.bite.grain.eater = null;
      s.bite = null;
      return;
    }
    const nx = Math.cos(s.h), ny = Math.sin(s.h);
    const mouthX = s.x+nx*s.mouthReach*s.size, mouthY = s.y+ny*(s.swimRise??TANK_RISE)*s.mouthReach*s.size;
    if(s.bite && s.bite.grain.batch!==s.meal){
      s.bite.grain.eater = null;
      s.bite = null;
    }
    if(s.bite){
      const bite = s.bite;
      bite.time += dt;
      const closeAt = .34;
      const opening = Math.min(bite.time/.12,1,(closeAt-bite.time)/.13);
      s.mouthOpen = Math.max(0,opening);
      const i = grains.indexOf(bite.grain);
      if(i>=0 && bite.time>=.08){
        const pellet = bite.grain.mesh.position, suction = Math.min(1,dt*18);
        pellet.x += (mouthX-pellet.x)*suction;
        pellet.y += (mouthY-pellet.y)*suction;
        if(bite.time>=.16 && Math.hypot(pellet.x-mouthX,pellet.y-mouthY)<5){
          ripple(mouthX,mouthY,0.10);
          bite.grain.batch.fed.add(s);
          removeGrain(i); eaten++;
        }
      }
      if(bite.time>=closeAt){
        bite.grain.eater = null;
        s.bite = null;
      }
      return;
    }
    const batch = s.meal;
    if(!batch) return;
    let own = null, nearest = null, distance = Infinity;
    for(const grain of batch.grains){
      if(grain.eater) continue;
      if(grain.owner===s){ own = grain; break; }
      if(grain.owner && grain.age<16) continue;
      const p = grain.mesh.position, d = Math.hypot(p.x-mouthX,p.y-mouthY);
      if(d<distance){ nearest = grain; distance = d; }
    }
    nearest = own || nearest;
    if(!nearest){
      const order = batch.school.indexOf(s);
      const [x,y] = inside(slotX(batch)+(order%5-2)*45,seen.h/2-114-Math.floor(order/5)*41);
      s.food = {x,y};
      return;
    }
    const pellet = nearest.mesh.position;
    distance = Math.hypot(pellet.x-mouthX,pellet.y-mouthY);
    const inReach = liveFood ? canTakeLiveFood(s,nearest,nx,ny)
      : distance<16+s.size*4 && (pellet.x-s.x)*nx+(pellet.y-s.y)*ny>0;
    if(inReach){
      nearest.eater = s;
      s.bite = {grain:nearest,time:0};
      if(liveFood){
        s.bite.start = pellet.clone();
        s.bite.scale = nearest.mesh.scale.clone();
      }
    }else s.food = pellet;
  });
}
function updateTankWater(dt){
  sand.visible = aquarium;
  if(!aquarium) return;
  sand.position.set(0,-seen.h/2+19,-325);
  sand.scale.set(seen.w*0.56,32,1);
  nextBubble-=dt;
  if(nextBubble<=0){
    const side = Math.random()<0.5 ? -1 : 1;
    const mesh = new T.Mesh(bubbleShape,bubbleSurface);
    mesh.position.set(side*seen.w*0.24+(Math.random()-0.5)*30,-seen.h/2+28,-285);
    mesh.scale.setScalar(3+Math.random()*5);
    scene.add(mesh);
    bubbles.push({mesh,speed:63+Math.random()*62,phase:Math.random()*6});
    nextBubble=0.16+Math.random()*0.26;
  }
  for(let i=bubbles.length-1;i>=0;i--){
    const b=bubbles[i], p=b.mesh.position;
    p.y+=b.speed*dt;
    p.x+=Math.sin(p.y*0.03+b.phase)*dt*13;
    if(p.y>seen.h/2-10){scene.remove(b.mesh);bubbles.splice(i,1);}
  }
}
function disposeRipple(ring){
  scene.remove(ring.m);
  ring.m.geometry.dispose(); ring.m.material.dispose();
}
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
  if(empty || !musicOn || document.hidden || !audio) return;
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
// Guard rings travel with their swimmers. A held ring pauses for 3D turning.
let ringOn = false;
const Z = new T.Vector3(0,0,1), axis = new T.Vector3(), turnBy = new T.Quaternion();
const RIM = 1.04, RING_GAP = 5;
const GUARD_DIRECTIONS = [0,0.45,-0.45,0.9,-0.9,1.45,-1.45,2.15,-2.15,PI];
const guardRay = new T.Raycaster();
guardRay.ray.direction.set(0,0,-1);

function guardArea() {
  const footer = document.querySelector('.three-footer');
  const obscured = aquarium || document.body.classList.contains('full') ? 0 : (footer?.offsetHeight || 0)/viewScale;
  return {
    left:-seen.w/2+5, right:seen.w/2-5-(turn ? obscured : 0),
    bottom:-seen.h/2+5+(turn ? 0 : obscured), top:seen.h/2-5
  };
}

function ringFits(r,x,y,area,others,skip=null,gap=RING_GAP) {
  const rim = r*RIM;
  return x-rim >= area.left && x+rim <= area.right && y-rim >= area.bottom && y+rim <= area.top &&
    !others.some(g=>g!==skip && Math.hypot(x-g.x,y-g.y)<rim+g.r*RIM+gap);
}

function arrangeRings(guards) {
  if (!guards.length) return;
  const area = guardArea();
  // Use one factor for all models. Try their current positions first, then the nearest open spot.
  for (let factor=1; ; factor*=0.86) {
    const placed = [];
    const gap = RING_GAP + 7*factor;
    for (const s of guards) {
      const g = s.guard, size = s.size*factor, r = s.ringRadius*size+7*factor;
      const rim = r*RIM, {left,right,bottom,top} = area;
      if (right-left<rim*2 || top-bottom<rim*2) break;
      const x = Math.max(left+rim,Math.min(right-rim,g.x));
      const y = Math.max(bottom+rim,Math.min(top-rim,g.y));
      let best = ringFits(r,x,y,area,placed,null,gap) ? {x,y} : null;
      if (!best) {
        const step = Math.max(5,r*0.25);
        let distance = Infinity;
        for (let cy=bottom+rim; cy<=top-rim; cy+=step) {
          for (let cx=left+rim; cx<=right-rim; cx+=step) {
            const d = (cx-x)**2+(cy-y)**2;
            if (d>=distance || !ringFits(r,cx,cy,area,placed,null,gap)) continue;
            best = {x:cx,y:cy};
            distance = d;
          }
        }
      }
      if (!best) break;
      placed.push({g,x:best.x,y:best.y,r,size});
    }
    if (placed.length===guards.length) {
      for (const {g,x,y,r,size} of placed) Object.assign(g,{x,y,r,size,factor});
      return;
    }
    // During a transient near-zero viewport, wait for the next resize to lay out the rings.
    if (factor<0.02) return;
  }
}

function addRing(s, feedback=true) {
  if (s.guard) return;
  const m = new T.Group();
  const paint = (geometry,color,opacity)=>m.add(new T.Mesh(geometry,new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false})));
  paint(new T.CircleGeometry(1,64),'#ffe27a',0.14);
  paint(new T.RingGeometry(0.93,1,64),'#ffc928',0.95);
  paint(new T.RingGeometry(1,RIM,64),'#ffffff',0.9);
  m.visible = false;
  scene.add(m);
  s.guard = {x:s.x,y:s.y,m,r:0,size:s.size,q:new T.Quaternion(),direction:s.h,course:s.h,nextTurn:1+Math.random()*3,finger:null};
  Object.assign(s,{finger:null,flee:null,dart:0,hop:0,v:0,roll:0,spin3:0,turning:false});
  guardLayoutDirty = true;
  if (feedback) ripple(s.x,s.y,0.8);
}

function ringAll() {
  clearFingers();
  for (const s of all) {
    if (s.guard) s.guard.finger = null;
    addRing(s,false);
  }
  bloop();
}

function dropRing(s) {
  if (!s.guard) return;
  scene.remove(s.guard.m);
  s.guard.m.children.forEach(c=>{ c.geometry.dispose(); c.material.dispose(); });
  if (s.world) {
    s.obj.quaternion.identity();
    s.obj.position.set(0,0,0);
  }
  s.guard = null;
  s.to = somewhere();
  s.rest = 3+Math.random()*4;
  guardLayoutDirty = true;
}

function ringUnder(x,y) {
  return all.find(s=>s.guard?.r && Math.hypot(x-s.guard.x,y-s.guard.y)<=s.guard.r);
}

function moveGuard(s,dt,area,others) {
  const g = s.guard;
  if (!g.r) return;
  if (!g.finger) {
    g.nextTurn -= dt;
    if (g.nextTurn<=0) {
      g.course = g.direction + (Math.random()-0.5)*PI*1.7;
      g.nextTurn = 1.5+Math.random()*3;
    }
    const angle = Math.atan2(Math.sin(g.course-g.direction),Math.cos(g.course-g.direction));
    const direction = g.direction+Math.max(-dt*2,Math.min(dt*2,angle));
    const distance = (24+s.speed*27)*dt;
    for (const offset of GUARD_DIRECTIONS) {
      const a = direction+offset;
      const x = g.x+Math.cos(a)*distance, y = g.y+Math.sin(a)*distance;
      if (!ringFits(g.r,x,y,area,others,g)) continue;
      Object.assign(g,{x,y,direction:a});
      if (Math.abs(offset)>1) g.course = a;
      break;
    }
  }
  s.x = g.x;
  s.y = g.y;
  g.m.visible = true;
  g.m.position.set(g.x,g.y,0);
  g.m.scale.set(g.r,g.r,1);
}
// keeps a point outside every ring, stepping a little round it so that nobody gets stuck
function keepOut(p,pad,skip){
  for(let pass=0;pass<4;pass++) for(const o of all){ const g = o.guard; if(!g || o===skip) continue;
    let dx = p.x-g.x, dy = p.y-g.y, d = Math.hypot(dx,dy); const want = g.r+pad;
    if(d>=want) continue;
    if(d<1){ dx = 1; dy = 0; d = 1; }
    p.x = g.x+dx/d*want; p.y = g.y+dy/d*want;
  }
}
// Body slides tumble freely in 3D; sliding the rim turns it like a wheel.
function twist(f,x,y) {
  const g = f.s.guard;
  if (f.wheel) {
    const a = Math.atan2(y-g.y,x-g.x)-Math.atan2(f.y-g.y,f.x-g.x);
    turnBy.setFromAxisAngle(Z,a);
  } else {
    const dx = x-f.x, dy = y-f.y, d = Math.hypot(dx,dy);
    if (d===0) return;
    turnBy.setFromAxisAngle(axis.set(-dy/d,dx/d,0),d/55);
  }
  g.q.premultiply(turnBy).normalize();
}
// a tap is a short touch that hardly moves
const isTap = f=>f.far<14 && (f.end??performance.now())-f.at<600; // by the touch's own clock, so a slow device still sees a tap
// fingers. kind 'lead': one friend follows it. kind 'pinch': resizing. kind 'water': a splash
const fingers = new Map();
const CLOSEUP_LAYER = 1, CLOSEUP_HOLD = 600;
const closeupCamera = new T.OrthographicCamera(-1,1,1,-1,camera.near,camera.far);
closeupCamera.layers.set(CLOSEUP_LAYER);
scene.children.filter(o=>o.isLight).forEach(o=>o.layers.enable(CLOSEUP_LAYER));
let closeup = null;

function clearCloseup(){
  if(!closeup) return;
  for(const object of [closeup.finger.s.obj,closeup.guard.m]){
    object.traverse(mesh=>mesh.layers.disable(CLOSEUP_LAYER));
  }
  closeup = null;
}

function viewDuringHold(now,dt){
  if(!aquarium) return camera;
  if(closeup && closeup.finger.s.guard!==closeup.guard) clearCloseup();
  if(!closeup){
    const finger = fingers.size===1 ? fingers.values().next().value : null;
    const guard = finger?.s?.guard;
    if(finger?.kind!=='ring' || !guard?.r || finger.pinched || finger.far>=14 || now-finger.at<CLOSEUP_HOLD) return camera;
    closeup = {finger,guard,progress:0};
    finger.inspected = true;
    finger.wheel = false;
    for(const object of [finger.s.obj,guard.m]){
      object.traverse(mesh=>mesh.layers.enable(CLOSEUP_LAYER));
    }
  }

  const {finger,guard} = closeup;
  const held = !finger.up && guard.finger===finger;
  closeup.progress = Math.max(0,Math.min(1,closeup.progress+(held?1:-1)*dt/0.24));
  if(!held && closeup.progress===0){
    clearCloseup();
    return camera;
  }

  // The ring is centered in the water. Use a separate camera so the touch
  // coordinates and the fish's normal position stay in the original tank.
  const k = closeup.progress**2*(3-2*closeup.progress);
  const target = Math.max(1,Math.min(seen.w,seen.h)*0.82/(2*guard.r*RIM));
  const zoom = 1+(target-1)*k, centre = 1-(1-k)/zoom;
  closeupCamera.left = camera.left/zoom;
  closeupCamera.right = camera.right/zoom;
  closeupCamera.bottom = camera.bottom/zoom;
  closeupCamera.top = camera.top/zoom;
  closeupCamera.position.set(guard.x*centre,guard.y*centre,camera.position.z);
  closeupCamera.updateProjectionMatrix();
  return closeupCamera;
}

function clearFingers(){
  fingers.forEach(f=>{ f.up = true; });
  fingers.clear();
  clearCloseup();
}
const tankPointerRay = new T.Raycaster(new T.Vector3(),new T.Vector3(0,0,-1));
const touchOffsets = [[0,0],[-1,0],[1,0],[0,-1],[0,1],[-0.7,-0.7],[0.7,-0.7],[-0.7,0.7],[0.7,0.7]];
function touchedTankFish(x,y){
  const tolerance = liveFood ? 0 : Math.min(18,5/viewScale);
  const nearby = all.filter(s=>!s.guard && Math.hypot(x-s.x,y-s.y)<s.ringRadius*s.size+tolerance+8);
  if(!nearby.length) return null;
  nearby.forEach(s=>s.obj.updateWorldMatrix(true,true));
  // Use only the visible silhouette in Big Swimmers, where a near miss
  // should still let the child call the school. Keep the allowance for small fish.
  for(const [dx,dy] of touchOffsets){
    tankPointerRay.ray.origin.set(x+dx*tolerance,y+dy*tolerance,1400);
    let picked = null, nearest = Infinity;
    for(const s of nearby){
      const hit = tankPointerRay.intersectObject(s.obj,true).find(result=>result.object.visible);
      if(hit && hit.distance<nearest){ picked = s; nearest = hit.distance; }
    }
    if(picked || liveFood) return picked;
  }
  return null;
}
function touched(x,y){ // the swimmer under this place, the topmost first
  if(aquarium) return touchedTankFish(x,y);
  for(let i=all.length-1;i>=0;i--){ const s = all[i];
    if (s.guard) continue;
    if(s.hit){ if(s.hit(x,y)<s.wide*s.size) return s; continue; }
    const c = s.upright?1:Math.cos(s.h), n = s.upright?0:Math.sin(s.h), dx = x-s.x, dy = y-s.y;
    const along = dx*c+dy*n, side = -dx*n+dy*c;
    const half = (s.upright?s.wide:s.len/2)*s.size, wide = (s.upright?s.len/2:s.wide)*s.size;
    if(Math.pow(along/(half+14),2)+Math.pow(side/(wide+14),2)<1) return s;
  }
  return null;
}
let gatherNext = false; // the pond alternates between scattering and gathering
let schoolTouch = null;

// Assign each row by vertical position, then order swimmers left to right.
// Give long tails and tall fins enough space in the final school.
function schoolRows(fish,columns){
  const rows = [], rowGap = seen.w>seen.h*1.6 ? 48 : 22;
  for(let i=0;i<fish.length;i+=columns){
    const group = fish.slice(i,i+columns);
    const y = group.reduce((sum,s)=>sum+s.y,0)/group.length;
    const row = group.sort((a,b)=>a.x-b.x).map(s=>{
      const {length,height,thickness,centerX,centerZ} = s.swimBody;
      const side = Math.cos(s.h)>=0 ? 1 : -1;
      return {s,heading:side>0?0:PI,offsetX:centerX*s.size*side,offsetY:centerZ*s.size,
        width:length*2*s.size+18,height:(height*2+thickness*0.52)*s.size+rowGap};
    });
    rows.push({fish:row,y,width:row.reduce((sum,p)=>sum+p.width,0),height:Math.max(...row.map(p=>p.height))});
  }
  rows.sort((a,b)=>a.y-b.y);
  const width = Math.max(...rows.map(row=>row.width)), height = rows.reduce((sum,row)=>sum+row.height,0);
  const points = [];
  let y = -height/2;
  for(const row of rows){
    let x = -row.width/2;
    for(const point of row.fish){
      points.push({...point,x:x+point.width/2-point.offsetX,y:y+row.height/2-point.offsetY});
      x += point.width;
    }
    y += row.height;
  }
  return {points,width,height};
}
function planSchool(fish,touch){
  if(!fish.length) return null;
  fish.sort((a,b)=>a.swimBody.height*a.size-b.swimBody.height*b.size);
  const preferred = touch ? 4 : seen.w>seen.h*1.6 ? 6 : 4;
  const orders = touch ? [fish,fish.slice().sort((a,b)=>a.y-b.y)] : [fish];
  const area=shore();
  let best, lowest = Infinity;
  for(const order of orders){
    for(let columns=Math.max(1,preferred-2);columns<=preferred+3;columns++){
      const plan = schoolRows(order,columns);
      const xs=plan.points.map(p=>p.x), ys=plan.points.map(p=>p.y);
      Object.assign(plan,{minX:Math.min(...xs),maxX:Math.max(...xs),minY:Math.min(...ys),maxY:Math.max(...ys)});
      const overflow = Math.max(0,plan.width+24-seen.w)+Math.max(0,plan.height+24-seen.h)
        +Math.max(0,plan.maxX-plan.minX-2*area.x)+Math.max(0,plan.maxY-plan.minY-2*area.y);
      let cost=overflow*8+Math.abs(columns-preferred)*11+(plan.width+plan.height)*0.08;
      if(touch){
        const [x,y] = schoolOrigin(plan,touch.x,touch.y);
        const travel = plan.points.reduce((sum,p)=>sum+Math.hypot(x+p.x-p.s.x,y+p.y-p.s.y),0)/fish.length;
        // Keep the formation close to the tap and favour assignments that
        // let the fish approach in the order they are already swimming.
        cost += Math.hypot(plan.width,plan.height)*.32+Math.hypot(x-touch.x,y-touch.y)*1.6+travel*.52;
      }
      if(cost<lowest){
        best=plan;
        lowest=cost;
      }
    }
  }
  return best;
}
function schoolOrigin(plan,x,y){
  const area=shore();
  const fit = (value,min,max,extent,visual)=>{
    const start = Math.max(-extent-min,-visual), end = Math.min(extent-max,visual);
    return start<=end ? Math.max(start,Math.min(end,value)) : (start+end)/2;
  };
  const spareY = Math.max(0,area.y-(plan.maxY-plan.minY)/2);
  return [fit(x,plan.minX,plan.maxX,area.x,(seen.w-plan.width)/2-12),
    fit(y,plan.minY,plan.maxY,area.y-Math.min(24,spareY),(seen.h-plan.height)/2-12)];
}
function guideSchool(f){
  if(!f.school) f.school = planSchool(all.filter(s=>!s.finger && !s.guard),liveFood ? f : null);
  if(!f.school) return;
  if(schoolTouch!==f){
    stopSchool();
    for(const {s} of f.school.points){
      s.food = null;
      if(s.bite && (!liveFood || s.bite.time<biteTiming.lips)){
        s.bite.grain.eater = null;
        s.bite = null;
      }
      s.departure = null;
      if(liveFood) s.jawPulse = 0;
    }
  }
  schoolTouch = f;
  const [x,y] = schoolOrigin(f.school,f.x,f.y);
  for(const point of f.school.points){
    const s = point.s;
    if(s.finger || s.guard) continue;
    const target = onShore(x+point.x,y+point.y);
    if(s.flee?.finger!==f || Math.hypot(target[0]-s.flee.anchor[0],target[1]-s.flee.anchor[1])>32){
      s.flee = {finger:f,heading:point.heading,anchor:target};
    }
    s.flee.to = target;
    s.flee.at = [f.x,f.y];
    s.hop = 0;
  }
}

function stopSchool(){
  const f = schoolTouch;
  if(!f) return;
  schoolTouch = null;
  f.gather = false;
  for(const {s} of f.school.points){
    if(s.flee?.finger!==f) continue;
    s.flee = null;
    s.to = somewhere();
    s.rest = 4+Math.random()*5;
  }
}

// Let the school wait together once it reaches the tap.
function finishSchool(dt){
  const f = schoolTouch;
  if(!f?.up) return;
  const swimming = f.school.points.filter(({s})=>s.flee?.finger===f);
  if(f.wait===undefined){
    f.travel = (f.travel||0)+dt;
    const gaps = swimming.map(({s})=>Math.hypot(s.flee.to[0]-s.x,s.flee.to[1]-s.y));
    const atSlot = gaps.filter(gap=>gap<33).length;
    // At a wall, a fish can settle in the clear water beside its slot.
    // Wait for the rest of the school before asking any of them to leave.
    const allNearby = !liveFood && swimming.every(({s,width})=>swimming.some(other=>{
      const [x,y]=other.s.flee.to;
      return Math.hypot(x-s.x,y-s.y)<Math.max(52,width);
    }));
    const arrived = atSlot===swimming.length || (f.travel>4.5 && allNearby);
    if(!arrived) return;
    for(const {s} of swimming){
      s.flee.to = [s.x,s.y];
      s.flee.heading = s.h;
      s.flee.route = null;
      s.flee.passing = false;
    }
    f.wait = 0;
  }
  f.wait += dt;
  if(f.wait>=3) stopSchool();
}
function gather(f){
  if(aquarium){ guideSchool(f); return; }
  all.filter(o=>!o.finger && !o.guard).forEach((o,k)=>{
    const a = k*2.4, r = 60+Math.sqrt(k)*55;
    o.flee = {to:inside(f.x+Math.cos(a)*r*1.15, f.y+Math.sin(a)*r*0.9), at:[f.x,f.y], finger:f, time:0, stay:3+Math.random()*1.5}; o.hop = 0;
  });
}
function press(id,x,y){
  if(closeup && !closeup.finger.up) return;
  const held = ringUnder(x,y);
  if(held){
    const a = [...fingers.values()].find(p=>p.kind==='ring' && p.s===held);
    if(a){ a.pinched = true; fingers.set(id,{kind:'pinch',x,y,s:held,other:a,start:Math.max(30,Math.hypot(x-a.x,y-a.y)),size:held.size}); return; }
    guardRay.ray.origin.set(x,y,1400);
    held.obj.updateMatrixWorld(true);
    const wake = held.obj.userData.wake;
    const body = guardRay.intersectObject(held.obj,true).some(hit=>hit.object.visible && !wake?.includes(hit.object));
    const f = {kind:'ring',x,y,x0:x,y0:y,far:0,at:performance.now(),s:held,body,
      wheel:!body && Math.hypot(x-held.guard.x,y-held.guard.y)>held.guard.r*0.66};
    held.guard.finger = f;
    fingers.set(id,f);
    ripple(x,y,0.5); return;
  }
  const s = touched(x,y);
  if(s && s.finger){ // a second finger on a held friend: pinch
    const a = s.finger;
    a.pinched = true;
    fingers.set(id,{kind:'pinch',x,y,s,other:a,start:Math.max(30,Math.hypot(x-a.x,y-a.y)),size:s.size});
    return;
  }
  const f = {kind:s?'lead':'water',x,y,x0:x,y0:y,far:0,at:performance.now(),s};
  fingers.set(id,f);
  if(s){ s.finger = f; s.flee = null; s.departure = null; s.jawPulse = 0; s.dart = 0; s.lane = 0; s.pass = null; s.hop = 0; hello(s); ripple(s.x,s.y,0.7); return; }
  ripple(x,y,1.6); ripple(x,y,2.6);
  if(aquarium){
    f.gather = true;
  }else{
    f.gather = gatherNext; gatherNext = !gatherNext;
  }
  if(f.gather){ bloop(); gather(f); return; }
  splash();
  all.forEach(o=>{ if(!o.finger && !o.guard){
    o.flee = {to:outFrom(x,y,o),time:0,stay:1+Math.random()*1.2};
    o.departure = null;
    o.hop = 0;
  } });
}
function slide(id,x,y){
  const f = fingers.get(id); if(!f) return;
  if(f.kind!=='pinch') f.far = Math.max(f.far,Math.hypot(x-f.x0,y-f.y0));
  if(f.kind==='ring' && !f.pinched && f.s.guard) twist(f,x,y);
  if (f.kind==='pinch') {
    f.s.size = Math.max(0.6,Math.min(1.9,f.size*Math.hypot(x-f.other.x,y-f.other.y)/f.start));
    if (f.s.guard) guardLayoutDirty = true;
  }
  else if(f.kind==='lead' && Math.hypot(x-f.x,y-f.y)>12 && Math.random()<0.2) ripple(x,y,0.6);
  f.x = x; f.y = y;
  if(f.kind==='water' && f.gather) gather(f);
}
function release(id,cancelled=false){
  const f = fingers.get(id); if(!f) return;
  fingers.delete(id); f.up = true;
  const tapped = !cancelled && !f.pinched && isTap(f);
  if(f.kind==='ring'){
    for(const [id,p] of fingers) if(p.kind==='pinch' && p.other===f) fingers.delete(id);
    if (f.s.guard) f.s.guard.finger = null;
    if(tapped && f.body && !f.inspected){
      if(liveFood && !f.s.bite) f.s.jawPulse = jawPreviewDuration;
      if(ringOn){ dropRing(f.s); bloop(); }
    }
    return;
  }
  if(f.kind!=='lead') return;
  const s = f.s;
  if(liveFood && tapped && !s.bite) s.jawPulse = jawPreviewDuration;
  if(ringOn && tapped){ addRing(s); bloop(); return; }
  s.finger = null; s.to = away(f.x,f.y); s.dart = aquarium ? 0.75 : 1.4; s.rest = 2+Math.random()*3;
  if(aquarium) s.v = Math.min(s.v,120);
  for(const [id,p] of fingers) if(p.kind==='pinch' && p.other===f) fingers.delete(id);
  if(aquarium && !liveFood && tapped) gather(f);
  ripple(f.x,f.y,1.3); bloop();
}
canvas.addEventListener('pointerdown',e=>{ e.preventDefault(); canvas.setPointerCapture?.(e.pointerId); press(e.pointerId,...toPool(e)); const f = fingers.get(e.pointerId); if(f) f.at = e.timeStamp; });
canvas.addEventListener('pointermove',e=>{ if(fingers.has(e.pointerId)) slide(e.pointerId,...toPool(e)); });
const lift = e=>{ const f = fingers.get(e.pointerId); if(f) f.end = e.timeStamp; release(e.pointerId,e.type==='pointercancel'); };
addEventListener('pointerup',lift); addEventListener('pointercancel',lift);
canvas.addEventListener('lostpointercapture',e=>{ if(aquarium) release(e.pointerId,true); });
addEventListener('blur',()=>{ for (const id of fingers.keys()) release(id,true); });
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
const turnAngle = (target,current)=>Math.atan2(Math.sin(target-current),Math.cos(target-current));
const room2 = s=>(s.world?34:Math.min(78,s.len*0.34))*s.size;

const schoolBounds = new T.Box3();
function clearanceBox(obj,x,y,pad){
  const bounds = schoolBounds.setFromObject(obj);
  const left=bounds.min.x-x-pad, right=bounds.max.x-x+pad;
  const bottom=bounds.min.y-y-pad, top=bounds.max.y-y+pad;
  return {left,right,bottom,top,cx:(left+right)*0.5,cy:(bottom+top)*0.5,
    rx:(right-left)*0.53,ry:(top-bottom)*0.53};
}
function fishClearance(fish){
  const {x,y} = fish.obj.position;
  const full = clearanceBox(fish.obj,x,y,3);
  return {...full,parts:fish.outlineParts.map(mesh=>({...clearanceBox(mesh,x,y,1),mesh}))};
}
function overlapSize(a,x,y,b,cx,cy){
  const width = Math.min(x+a.right,cx+b.right)-Math.max(x+a.left,cx+b.left);
  const height = Math.min(y+a.top,cy+b.top)-Math.max(y+a.bottom,cy+b.bottom);
  return width>0&&height>0 ? width*height : 0;
}
function spacingOverlap(x,y,box,traffic,self){
  let overlap = 0;
  for(const other of traffic){
    if(other===self || !other.box || other.fish.guard || !overlapSize(box,x,y,other.box,other.x,other.y)) continue;
    for(const piece of box.parts) for(const neighbour of other.box.parts){
      const dx=(other.x+neighbour.cx-x-piece.cx)/(piece.rx+neighbour.rx);
      const dy=(other.y+neighbour.cy-y-piece.cy)/(piece.ry+neighbour.ry);
      if(dx*dx+dy*dy<1) overlap = Math.max(overlap,overlapSize(piece,x,y,neighbour,other.x,other.y));
    }
  }
  return overlap;
}
const cross = (a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
function hullEdge(points){
  const edge=[];
  for(const p of points){
    while(edge.length>1&&cross(edge[edge.length-2],edge[edge.length-1],p)<=0) edge.pop();
    edge.push(p);
  }
  edge.pop();
  return edge;
}
function partHulls(part){
  if(part.hulls) return part.hulls;
  part.hulls=[];
  part.mesh.traverse(m=>{
    if(!m.isMesh || !m.visible) return;
    const pos=m.geometry.attributes.position, t=m.matrixWorld.elements, points=[];
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
      points.push({x:t[0]*x+t[4]*y+t[8]*z+t[12],y:t[1]*x+t[5]*y+t[9]*z+t[13]});
    }
    points.sort((a,b)=>a.x-b.x || a.y-b.y);
    part.hulls.push([...hullEdge(points),...hullEdge(points.reverse())]);
  });
  return part.hulls;
}
function silhouetteIntersection(subject,clip){
  for(let i=0;i<clip.length;i++){
    const a=clip[i], b=clip[(i+1)%clip.length], input=subject;
    subject=[];
    for(let j=0;j<input.length;j++){
      const p=input[j], q=input[(j+1)%input.length], dp=cross(a,b,p), dq=cross(a,b,q);
      if(dp>=0) subject.push(p);
      if((dp<0)!==(dq<0)){
        const k=dp/(dp-dq);
        subject.push({x:p.x+(q.x-p.x)*k,y:p.y+(q.y-p.y)*k});
      }
    }
    if(subject.length<3) return 0;
  }
  let area=0;
  for(let i=0;i<subject.length;i++){
    const a=subject[i], b=subject[(i+1)%subject.length];
    area+=a.x*b.y-a.y*b.x;
  }
  return Math.abs(area)*0.5;
}
function visibleOverlap(x,y,box,traffic,self){
  let overlap=0;
  for(const other of traffic){
    if(other===self || !other.box || other.fish.guard || !overlapSize(box,x,y,other.box,other.x,other.y)) continue;
    for(const a of box.parts) for(const b of other.box.parts){
      if(!overlapSize(a,x,y,b,other.x,other.y)) continue;
      for(const p of partHulls(a)) for(const q of partHulls(b)){
        overlap=Math.max(overlap,silhouetteIntersection(p,q));
      }
    }
  }
  return overlap;
}
function tankTraffic(){
  const checkShapes = schoolTouch || all.some(fish=>fish.food || fish.departure);
  return all.map(fish=>{
    const speed = fish.finger || fish.guard || fish.bite ? 0 : fish.v;
    const forward = Math.cos(fish.h), rise = Math.sin(fish.h);
    const {length,thickness,height} = fish.swimBody;
    const radius = fish.guard?.r, sideView = Math.hypot(forward,rise*TANK_RISE);
    return {fish,x:fish.x,y:fish.y,speed,vx:forward*speed,vy:rise*speed,
      radius:radius || room2(fish),halfX:radius || fish.size*Math.hypot(length*forward,thickness*rise,height*0.20),
      halfY:radius || fish.size*Math.hypot(length*rise*TANK_RISE,height*sideView,thickness*0.24),
      box:checkShapes ? fishClearance(fish) : null,
      feeding:Boolean(fish.food || fish.bite)};
  });
}
const sharingFood = (s,other)=>(s.food || s.bite) && other.feeding && !other.fish.guard;
function tankGap(s,other){
  return (room2(s)+other.radius)*(sharingFood(s,other) ? 0.68 : 1) + 5;
}

// Compare the openings on either side. A wall or another swimmer can make the
// usual passing side unavailable.
function laneCost(s,traffic,area,angle,side,advance,gap){
  const offset = gap*1.15*side;
  const x = s.x+Math.cos(angle)*advance-Math.sin(angle)*offset;
  const y = s.y+Math.sin(angle)*advance+Math.cos(angle)*offset;
  let cost = (Math.max(0,Math.abs(x)-area.x)+Math.max(0,Math.abs(y)-area.y))*4;
  for(const other of traffic){
    if(other.fish===s) continue;
    const distance = Math.hypot(x-other.x-other.vx*0.28,y-other.y-other.vy*0.28);
    cost += Math.max(0,tankGap(s,other)-distance);
  }
  return cost;
}

function steerInTank(s,angle,distance,traffic,self,area){
  const ux = Math.cos(angle), uy = Math.sin(angle);
  const reach = Math.min(distance+35,210+Math.min(95,s.v));
  let obstacle = null, overtaker = null, nearest = Infinity, closestBehind = Infinity;
  for(const other of traffic){
    if(other.fish===s) continue;
    const x = other.x-s.x, y = other.y-s.y;
    const ahead = x*ux+y*uy, across = y*ux-x*uy;
    const halfX = self.halfX+other.halfX, halfY = self.halfY+other.halfY;
    const apart = sharingFood(s,other) ? 0.65 : 1.06;
    const alongGap = Math.hypot(halfX*ux,halfY*uy)*apart+9;
    const gap = Math.max(tankGap(s,other),Math.hypot(halfX*uy,halfY*ux)*apart+9);
    if(ahead>0 && ahead<reach){
      const projected = across+(other.vy*ux-other.vx*uy)*0.32;
      const clearance = across*projected<0 ? 0 : Math.min(Math.abs(across),Math.abs(projected));
      const score = ahead+clearance*0.55;
      if(clearance<gap*1.25 && score<nearest){
        nearest = score;
        obstacle = {other,ahead,clearance,gap,alongGap};
      }
    }else if(ahead<0 && ahead>-Math.max(165,alongGap+52) && Math.abs(across)<gap*0.95 &&
      other.speed>s.v+14 && other.vx*ux+other.vy*uy>other.speed*0.77 && -ahead<closestBehind){
      closestBehind = -ahead;
      overtaker = {other,ahead:-ahead,clearance:Math.abs(across),gap,alongGap};
    }
  }
  const trafficAhead = obstacle || overtaker;
  if(!trafficAhead){ s.pass = null; return 0; }

  const {other,ahead,clearance,gap,alongGap} = trafficAhead;
  const yielding = !obstacle;
  if(s.pass?.fish!==other.fish || s.pass.yielding!==yielding){
    const preferred = yielding ? 1 : -1;
    const advance = yielding ? 58 : Math.min(115,38+ahead*0.55);
    const cost = laneCost(s,traffic,area,angle,preferred,advance,gap);
    const alternative = laneCost(s,traffic,area,angle,-preferred,advance,gap);
    s.pass = {fish:other.fish,yielding,side:alternative+9<cost ? -preferred : preferred};
  }
  const urgency = Math.max(0,Math.min(1,1-(ahead-alongGap)/(yielding?95:140)));
  const crowded = Math.max(0,1-clearance/(gap*1.32));
  return s.pass.side*urgency*crowded*(yielding?1.26:2.08);
}

function roomAlongBox(s,other,a,b,ux,uy,step){
  const left=other.x-s.x+b.left-a.right, right=other.x-s.x+b.right-a.left;
  const bottom=other.y-s.y+b.bottom-a.top, top=other.y-s.y+b.top-a.bottom;
  const inside = left<0&&right>0&&bottom<0&&top>0;
  if(inside){
    // If a turn already brought two outlines close, let them swim apart.
    const facingAway = (left+right)*ux+(bottom+top)*uy<=0;
    return facingAway ? step : 0;
  }
  if(Math.abs(ux)<1e-6 && (left>=0||right<=0)) return step;
  if(Math.abs(uy)<1e-6 && (bottom>=0||top<=0)) return step;
  const startX=Math.abs(ux)<1e-6?-Infinity:(ux>0?left:right)/ux;
  const endX=Math.abs(ux)<1e-6?Infinity:(ux>0?right:left)/ux;
  const startY=Math.abs(uy)<1e-6?-Infinity:(uy>0?bottom:top)/uy;
  const endY=Math.abs(uy)<1e-6?Infinity:(uy>0?top:bottom)/uy;
  const enter=Math.max(startX,startY), exit=Math.min(endX,endY);
  return enter<=exit&&exit>0 ? Math.min(step,Math.max(0,enter)) : step;
}
function schoolClearStep(s,other,self,ux,uy,step){
  if(roomAlongBox(s,other,self.box,other.box,ux,uy,step)===step) return step;
  for(const a of self.box.parts) for(const b of other.box.parts){
    if(roomAlongBox(s,other,a,b,ux,uy,step)===step) continue;
    // The shapes of the belly and fins leave openings at box corners.
    const rx=a.rx+b.rx, ry=a.ry+b.ry;
    const x=(other.x+b.cx-s.x-a.cx)/rx, y=(other.y+b.cy-s.y-a.cy)/ry;
    const dx=ux/rx, dy=uy/ry, rate=Math.hypot(dx,dy);
    const ahead=(x*dx+y*dy)/rate, across=(y*dx-x*dy)/rate;
    if(ahead<=0 || Math.abs(across)>=1) continue;
    step=Math.min(step,Math.max(0,(ahead-Math.sqrt(1-across*across))/rate));
    if(step===0) return 0;
  }
  return step;
}
const schoolSteps = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];

// Plan around a blockage only when a fish has stopped making progress.
// The regular collision checks still protect every step along the route.
function routeAroundSwimmers(s,goal,traffic,self,area){
  const step = 42, [gx,gy] = goal, start = {x:s.x,y:s.y,col:0,row:0,previous:null};
  const queue = [start], visited = new Set(['0,0']);
  const free = (x,y)=>Math.abs(x)<=area.x && Math.abs(y)<=area.y &&
    spacingOverlap(x,y,self.box,traffic,self)<=36 &&
    traffic.every(o=>!o.fish.guard || Math.hypot(x-o.x,y-o.y)>o.radius+room2(s));
  let best = null, remaining = Infinity;
  for(let i=0;i<queue.length;i++){
    const current = queue[i];
    for(const [dx,dy] of schoolSteps){
      const col=current.col+dx, row=current.row+dy, key=col+','+row;
      if(Math.abs(col)>7 || Math.abs(row)>7 || visited.has(key)) continue;
      const x=start.x+step*col, y=start.y+step*row;
      if(!free(x,y) || (current!==start && !free((x+current.x)/2,(y+current.y)/2))) continue;
      visited.add(key);
      const next = {x,y,col,row,previous:current};
      queue.push(next);
      const distance = Math.hypot(gx-x,gy-y);
      if(distance<remaining){
        best=next;
        remaining=distance;
      }
    }
    if(remaining<30) break;
  }
  if(!best) return null;
  const route=[];
  for(let point=best;point.previous;point=point.previous) route.unshift([point.x,point.y]);
  return route;
}
function guidedGoal(s,goal,follow,dt,traffic,self){
  const area=shore();
  if(s.departure===follow || follow.finger?.wait!==undefined || !self.box) return goal;
  const distance=Math.hypot(goal[0]-s.x,goal[1]-s.y);
  const gatheringBigSwimmer = liveFood && follow.finger === schoolTouch;
  if(distance<(follow.best??Infinity)-12){
    follow.best=distance;
    follow.stuck=0;
    follow.delayed=0;
  }else if(distance>(gatheringBigSwimmer ? 33 : 46)){
    follow.stuck=(follow.stuck||0)+dt;
    follow.delayed=(follow.delayed||0)+dt;
  }
  if(s.food && (follow.passing || follow.delayed>1.4)){
    // Feeders leave in several directions at once. A blocked swimmer can
    // pass behind the others in the deeper water before approaching its food.
    follow.passing = true;
    return onShore(...goal);
  }
  if(gatheringBigSwimmer){
    follow.travel = (follow.travel||0)+dt;
    follow.startGap ??= distance;
    const progress = follow.startGap-distance;
    // Small advances while circling another swimmer can reset the usual
    // stall timer. Check the whole journey so a straggler still gets through.
    if(follow.passing || (distance>33 && follow.travel>Math.max(2.1,.9+progress/135))){
      follow.passing = true;
      return goal;
    }
  }
  if((follow.stuck||0)>1.25 && (!follow.route || follow.travelRoute>3.5)){
    follow.route = routeAroundSwimmers(s,goal,traffic,self,area);
    follow.travelRoute = 0;
    follow.stuck = 0;
  }
  if(follow.route){
    follow.travelRoute += dt;
    const point = follow.route[0];
    if(Math.hypot(point[0]-s.x,point[1]-s.y)<27) follow.route.shift();
    if(follow.route.length) return follow.route[0];
    follow.route = null;
  }
  const edge=area.y-34;
  if(Math.abs(s.y)>edge && Math.abs(goal[0]-s.x)>80) return [goal[0],Math.max(-edge,Math.min(edge,goal[1]))];
  return goal;
}
const schoolAngles = [0,-0.38,0.38,-0.75,0.75,-1.16,1.16,-1.65,1.65,-2.14,2.14,-2.66,2.66,PI];
function guidedCourse(s,follow,direct,distance,traffic,self,area){
  const reach = Math.min(142,Math.max(50,distance));
  const progressWeight = liveFood && follow.finger === schoolTouch ? 1.30 : .75;
  let best = -Infinity, course = direct;
  for(const offset of schoolAngles){
    const angle = direct+offset, ux = Math.cos(angle), uy = Math.sin(angle);
    let room = waterRoom(s,ux,uy,reach,area);
    for(const other of traffic){
      if(other===self || !other.box) continue;
      const broad = roomAlongBox(s,other,self.box,other.box,ux,uy,room);
      room = broad<38 && broad<room ? schoolClearStep(s,other,self,ux,uy,Math.min(50,room)) : broad;
      if(room===0) break;
    }
    const ahead = Math.cos(offset), continuity = Math.cos(angle-(follow.course??s.h));
    const score = Math.max(0,room)/reach*1.74+ahead*progressWeight+continuity*0.28;
    if(score>best){
      best = score;
      course = angle;
    }
  }
  follow.course = course;
  return turnAngle(course,direct);
}
function waterRoom(s,ux,uy,step,area){
  // Round-off at a tangent must not stop a fish swimming along the glass.
  if(ux>1e-6) step = Math.min(step,(area.x-s.x)/ux);
  if(ux<-1e-6) step = Math.min(step,(-area.x-s.x)/ux);
  if(uy>1e-6) step = Math.min(step,(area.y-s.y)/uy);
  if(uy<-1e-6) step = Math.min(step,(-area.y-s.y)/uy);
  return Math.max(0,step);
}
function advanceInTank(s,step,traffic,self,area,guided){
  const ux = Math.cos(s.h), uy = Math.sin(s.h);
  const padding = guided ? 11 : 6;
  for(const other of traffic){
    if(other===self) continue;
    if(guided?.passing && !other.fish.guard) continue;
    // The projected shapes are checked before a gathering fish is drawn.
    if(guided && other.box && !other.fish.guard) continue;
    const factor = sharingFood(s,other) ? 0.65 : 1.06;
    const gapX = (self.halfX+other.halfX)*factor+padding;
    const gapY = (self.halfY+other.halfY)*factor+padding;
    const x = (other.x-s.x)/gapX, y = (other.y-s.y)/gapY;
    const dx = ux/gapX, dy = uy/gapY, rate = Math.hypot(dx,dy);
    const ahead = (x*dx+y*dy)/rate, across = (y*dx-x*dy)/rate;
    if(ahead<=0 || Math.abs(across)>=1 || ahead-1>=step*rate) continue;
    // Stop before the other swimmer's space. The next frame can turn and
    // move into an opening, with no second pass that shifts its position.
    step = Math.min(step,Math.max(0,(ahead-Math.sqrt(1-across*across))/rate));
  }
  step = waterRoom(s,ux,uy,step,area);
  s.x += ux*step;
  s.y += uy*step;
  return step;
}

function swimInTank(s,dt,dx,dy,distance,fast,busy,traffic,self,guide){
  if(dt<=0) return;
  if(distance<7){
    s.v *= Math.exp(-dt*7);
    s.lane *= Math.exp(-dt*6);
    s.pass = null;
    if(s.flee?.heading!==undefined && !s.food){
      const turn = turnAngle(s.flee.heading,s.h);
      s.h += Math.max(-dt*2,Math.min(dt*2,turn));
    }
    return;
  }
  const angle = Math.atan2(dy,dx), area = shore();
  const lane = guide?.passing ? steerInTank(s,angle,distance,traffic.filter(o=>o.fish.guard),self,area) : guide
    ? guidedCourse(s,guide,angle,distance,traffic,self,area)
    : steerInTank(s,angle,distance,traffic,self,area);
  s.lane += (lane-s.lane)*(1-Math.exp(-dt*7));
  const target = angle+s.lane;
  const change = turnAngle(target,s.h), limit = dt*(busy?3.9:2.8);
  s.h += Math.max(-limit,Math.min(limit,change));
  // Brake during a U-turn. All automatic translation is along the current
  // heading, so the fish cannot travel tail-first while it turns.
  const forward = Math.max(0,Math.cos(turnAngle(target,s.h)));
  const want = Math.min(fast,distance*2.6)*forward**2;
  s.v += (want-s.v)*(1-Math.exp(-dt*(busy?6:3)));
  const step = Math.min(distance,s.v*dt*forward);
  const moved = advanceInTank(s,step,traffic,self,area,guide);
  if(moved<step) s.v *= Math.exp(-dt*5);
}

function move(s,dt,traffic,self,guide){
  if(s.bite){ s.v *= Math.max(0,1-dt*8); return; }
  if(s.jawPulse && !s.finger){
    // Let the child see the teeth from a gentle three-quarter angle.
    const facing = Math.cos(s.h)>=0 ? .63 : PI-.63;
    s.h += turnAngle(facing,s.h)*Math.min(1,dt*4.5);
    s.v *= Math.exp(-dt*7);
    return;
  }
  let goal = s.to, fast = 70*s.speed, look = null;
  if(s.finger){ goal = aquarium ? onShore(s.finger.x,s.finger.y) : [s.finger.x,s.finger.y]; fast = 620; look = goal; }
  else if(s.departure){
    goal = s.departure.to;
    fast = 190;
    s.departure.remaining -= dt;
    if(s.departure.remaining<=0 || Math.hypot(s.x-goal[0],s.y-goal[1])<20){
      s.departure = null;
      s.to = somewhere();
      s.rest = 2;
    }
  }
  else if(s.food){
    goal = [s.food.x,s.food.y];
    fast = Math.max(275,seen.w/7);
    look = goal;
  }
  else if(s.flee){ // to the shore or to the finger, a little wait there, then back to its own ways
    goal = s.flee.to; fast = aquarium ? 230 : 430; look = s.flee.at || null;
    if(liveFood) fast = Math.max(fast,Math.min(295,Math.max(seen.w,seen.h)/8));
    if(!aquarium || !s.flee.finger){
      s.flee.time += dt;
      const held = s.flee.finger && !s.flee.finger.up;
      if(!held && (Math.hypot(goal[0]-s.x,goal[1]-s.y)<14 || s.flee.time>3)){ s.flee.stay -= dt;
        if(s.flee.stay<=0){ s.flee = null; s.to = somewhere(); s.rest = 4+Math.random()*5; } }
    }
  } else if(s.dart>0){ s.dart -= dt; fast = aquarium ? 155 : Math.max(110,420*s.speed); }
  else if(s.kind==='frog'){ hopAbout(s,dt); return; }
  else if(s.rest<=0){ if(s.name.startsWith('duckling') && !duckMum.finger && Math.random()<0.8){
      const n = s.name.endsWith('1')?1:2; goal = s.to = inside(duckMum.x-Math.cos(duckMum.h)*95*n, duckMum.y-Math.sin(duckMum.h)*95*n); s.rest = 1.2; }
    else { s.to = somewhere(); s.rest = s.kind ? 9+Math.random()*14 : 4+Math.random()*7; goal = s.to; } }
  s.rest -= dt;
  if(guide) goal = guidedGoal(s,goal,guide,dt,traffic,self);
  const busy = s.finger || s.food || s.flee || s.departure || s.dart>0;
  const dx = goal[0]-s.x, dy = goal[1]-s.y, far = Math.hypot(dx,dy);
  if(aquarium && !s.finger){ swimInTank(s,dt,dx,dy,far,fast,busy,traffic,self,guide); return; }
  const want = Math.min(fast, far*(s.finger?6:2.6)); s.v += (want-s.v)*Math.min(1,dt*(busy?7:2));
  let face = null;
  if(far>12) face = Math.atan2(dy,dx); else if(look && far>4) face = Math.atan2(look[1]-s.y,look[0]-s.x);
  if(face!==null){ const d = Math.atan2(Math.sin(face-s.h),Math.cos(face-s.h)), most = dt*(busy?8:2.2);
    s.h += Math.max(-most,Math.min(most,d)); }
  if(far>3){ const step = Math.min(far,s.v*dt); s.x += dx/far*step; s.y += dy/far*step; }
}

// The Age 2 pond keeps its gentle separation nudge.
function apart(dt){
  const free = all.filter(s=>!s.finger && !s.hop && !s.guard), k = Math.min(1,dt*2.2)*0.5;
  for(let i=0;i<free.length;i++) for(let j=i+1;j<free.length;j++){ const a = free[i], b = free[j];
    let dx = b.x-a.x, dy = b.y-a.y, d = Math.hypot(dx,dy);
    const want = room2(a)+room2(b);
    if(d>=want) continue;
    if(d<1){ dx = Math.cos(i+j); dy = Math.sin(i+j); d = 1; }
    const push = (want-d)*k/d;
    [a.x,a.y] = onShore(a.x-dx*push,a.y-dy*push);
    [b.x,b.y] = onShore(b.x+dx*push,b.y+dy*push);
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
const tankForward = new T.Vector3(), tankUp = new T.Vector3(), tankSide = new T.Vector3();
const tankPose = new T.Matrix4();
function faceInTank(s){
  const rise = Math.sin(s.h), pitch=s.swimRise??TANK_RISE;
  tankForward.set(Math.cos(s.h),rise*pitch,rise*Math.sqrt(1-pitch*pitch));
  // The Age 4 glass is seen a little from above, with the dorsal side still up.
  tankUp.set(0,1,liveFood ? .17 : -.26);
  tankUp.addScaledVector(tankForward,-tankUp.dot(tankForward)).normalize();
  tankSide.crossVectors(tankUp,tankForward);
  s.obj.quaternion.setFromRotationMatrix(tankPose.makeBasis(tankForward,tankSide,tankUp));
}
function keepSwimmerSpace(s,goal,box,x,y,heading,z,dt,traffic,self,limit){
  if(visibleOverlap(s.x,s.y,box,traffic,self)<=limit) return box;
  const attemptedTurn = turnAngle(s.h,heading);

  // Try a small glide along the old heading before turning again. This lets
  // a tail clear a neighbour when the new angle would swing into it.
  s.x=x; s.y=y; s.h=heading;
  if(Math.hypot(goal[0]-x,goal[1]-y)>12){
    advanceInTank(s,90*dt,traffic,self,shore(),true);
  }
  s.obj.position.set(s.x,s.y,z);
  faceInTank(s);
  box = fishClearance(s);
  if(visibleOverlap(s.x,s.y,box,traffic,self)<=limit) return box;

  // If that lane is blocked too, try banking gently away before translating.
  s.x=x; s.y=y;
  s.obj.position.set(x,y,z);
  s.h=heading-attemptedTurn;
  faceInTank(s);
  box = fishClearance(s);
  if(visibleOverlap(x,y,box,traffic,self)<=limit) return box;

  s.h=heading;
  s.v*=Math.exp(-dt*5);
  faceInTank(s);
  return fishClearance(s);
}
function update(dt){
  updateTankWater(dt);
  if(aquarium) updateFeeding(dt);
  const guarded = all.filter(s=>s.guard);
  if (guardLayoutDirty) {
    arrangeRings(guarded.sort((a,b)=>b.ringRadius*b.size-a.ringRadius*a.size));
    guardLayoutDirty = false;
  }
  if (guarded.length) {
    const area = guardArea();
    const movingRings = guarded.filter(s=>s.guard.r).map(s=>s.guard);
    for (const s of guarded) moveGuard(s,dt*pace,area,movingRings);
  }
  if(!aquarium) apart(dt*pace); // before the pond's ring boundaries are enforced
  const traffic = aquarium ? tankTraffic() : null;
  all.forEach((s,i)=>{
    const d = dt*pace, self = traffic?.[i];
    const free = self?.box && !s.bite && !s.finger && !s.guard;
    const foodGoal = free && s.food ? [s.food.x,s.food.y] : null;
    const chasing = foodGoal && Math.hypot(foodGoal[0]-s.x,foodGoal[1]-s.y)>112;
    if(chasing){
      const route = s.foodRoute;
      if(!route || route.meal!==s.meal || Math.hypot(foodGoal[0]-route.x,foodGoal[1]-route.y)>140){
        s.foodRoute = {meal:s.meal,x:foodGoal[0],y:foodGoal[1],passing:route?.meal===s.meal && route.passing};
      }
    }else s.foodRoute = null;
    const guide = free ? (s.departure || (s.food ? s.foodRoute : s.flee?.finger && s.flee)) : null;
    const goal = guide ? (foodGoal || guide.to) : null;
    const x0=s.x, y0=s.y, heading=s.h;
    const overlapLimit = guide ? Math.max(4,visibleOverlap(x0,y0,self.box,traffic,self)) : 0;
    if(aquarium){
      const target = guide ? SCHOOL_RISE : TANK_RISE;
      s.swimRise += (target-s.swimRise)*(1-Math.exp(-d*7));
    }
    if(!s.guard){
      move(s,aquarium && s.finger && pace>0 ? dt : d,traffic,self,guide);
      if(!aquarium) turning(s,dt);
    }
    const size = s.guard?.size ?? s.size;
    // nobody else may cross into a ring
    s.avoid = s.guard ? null : p=>keepOut(p,26,s);
    if(aquarium){
      if(s.finger) keepOut(s,room2(s),s);
    }else if(!s.guard && !s.world){ const bx = s.x, by = s.y; keepOut(s,room2(s),s);
      if(s.x!==bx || s.y!==by){ const [gx,gy] = s.to; const side = (s.x-bx)*(gy-by)-(s.y-by)*(gx-bx)>0 ? -1 : 1, n = Math.hypot(s.x-bx,s.y-by)||1, step = 70*s.speed*d;
        s.x -= (s.y-by)/n*step*side; s.y += (s.x-bx)/n*step*side; keepOut(s,room2(s),s); } }
    else if(!s.guard) keepOut(s,40,s);
    if(aquarium && !s.guard){
      [s.x,s.y] = onShore(s.x,s.y);
      self.x = s.x;
      self.y = s.y;
    }
    const swim = s.guard ? 0.04 : Math.min(1,s.v/260);
    if(aquarium){
      const depth = guide?.passing ? (guide.finger ? -65-i*6 : -90-i*15) : 0;
      const previousDepth = s.feedDepth ?? 0;
      s.feedDepth = previousDepth+(depth-previousDepth)*(1-Math.exp(-d*4));
    }
    const z = s.guard ? 260+i : aquarium ? s.layer+s.feedDepth : s.finger||s.roll||s.spin3 ? 220 : s.floats ? 120+i : s.layer;
    if (s.world) {
      if (s.guard) {
        s.place(0,0,0,size,0,0,0,0,true);
        s.obj.position.set(s.x,s.y,z);
        s.obj.quaternion.copy(s.guard.q).multiply(q.setFromAxisAngle(Z,s.h));
      } else {
        s.place(s.x,s.y,s.h,size,d,swim,z,s.roll||s.spin3);
      }
    } else {
      s.obj.position.set(s.x,s.y,s.hop?200:z);
      s.obj.scale.setScalar(size*(s.hop?1+0.45*Math.sin(Math.min(1,s.hop)*PI):1));
      s.animate(!aquarium && s.guard?.finger ? 0 : d,swim,s,Boolean(self?.box));
      if(aquarium) faceInTank(s);
      else if(s.kind==='star'){ s.spin = (s.spin??s.h)+(s.guard?0:d*(0.08+swim*1.5)); s.obj.rotation.set(0,0,s.spin); }
      else if(s.upright){ const left = Math.cos(s.h-turn)<0; s.obj.rotation.set(0,0,turn); s.obj.scale.x = left?-size:size; }
      else s.obj.rotation.set(-s.tilt*Math.cos(s.h-turn),0,s.h);
      show3d(s);
    }
    if(self?.box){
      const next = fishClearance(s);
      self.box = guide && !guide.passing ? keepSwimmerSpace(s,goal,next,x0,y0,heading,z,d,traffic,self,overlapLimit) : next;
      self.x=s.x;
      self.y=s.y;
    }
    s.shade.visible = !aquarium && !s.real;
    const off = s.floats ? 34 : 55;
    s.shade.position.set(s.x-off*0.45+Math.sin(turn)*off*0.5, s.y-off, -390+i*0.1);
    s.shade.scale.set(s.len*size*(s.world?0.6:1.05), Math.max(s.len*0.34,s.wide*2)*size, 1); s.shade.rotation.z = s.upright?0:s.h;
  });
  if(liveFood) for(const swimmer of all){ if(swimmer.bite) moveLiveBite(swimmer); }
  if(aquarium) finishSchool(dt*pace);
  // hint rings in the middle of the pool while no one is touching
  idle -= dt; if(!aquarium && idle<=0 && !fingers.size){ ripple(0,0,1); idle = 2.2; }
  for(let i=rings.length-1;i>=0;i--){ const r = rings[i]; r.age += dt*Math.min(1,pace);
    const k = r.age/1.4; r.m.scale.setScalar(12+k*110*r.big); r.m.material.opacity = 0.7*(1-k);
    if(k>=1){ disposeRipple(r); rings.splice(i,1); } }
}
function frame(now){
  const elapsed = (now-last)/1000;
  update(Math.min(0.05,elapsed)); last = now;
  renderer.render(scene,viewDuringHold(now,elapsed));
  if ((aquarium ? AquaTank.ready : pondReady) && !document.body.classList.contains('pond-ready')) {
    document.body.classList.add('pond-ready');
    document.getElementById('pond-opening').hidden = true;
  }
  frameId = requestAnimationFrame(frame);
}
function startRoom(){
  fit();
  showSwimmers();
  last = performance.now();
  frameId = requestAnimationFrame(frame);
}
// New: everyone back to the starting places
function restart(){
  clearFingers(); gatherNext = false; schoolTouch = null; all.forEach(dropRing);
  if(aquarium) clearFeeding();
  const area = room();
  all.forEach((s,i)=>{
    const [x,y,h] = aquarium ? tankStart(i,all.length) : START[s.name];
    s.h = h;
    [s.x,s.y] = onShore(aquarium ? x*area.x : x-IW/2,aquarium ? y*area.y : IH/2-y);
    Object.assign(s,{v:0,size:aquarium?0.84:1,rest:1+Math.random()*3,dart:0,finger:null,flee:null,hop:0,roll:0,spin3:0,turning:false,lane:0,pass:null,swimRise:TANK_RISE});
    s.to = aquarium ? inside(s.x+Math.cos(h)*64,s.y+Math.sin(h)*40) : [s.x,s.y];
  });
  const plan = aquarium ? planSchool(all.slice()) : null;
  if(plan){
    const [x,y] = schoolOrigin(plan,0,0);
    const area = room();
    const stretchX = Math.max(1,area.x*0.88/Math.max(1,Math.abs(plan.maxX),Math.abs(plan.minX)));
    const stretchY = Math.max(1,area.y*0.85/Math.max(1,Math.abs(plan.maxY),Math.abs(plan.minY)));
    for(const point of plan.points){
      const s=point.s;
      const offset = liveFood ? Math.sin(all.indexOf(s)*2.39996)*22 : 0;
      [s.x,s.y] = onShore(x+point.x*stretchX,y+point.y*stretchY+offset);
      s.h = point.heading+offset*.006;
      s.to = inside(s.x+Math.cos(s.h)*36,s.y);
    }
  }
}
function setAge(next){
  if(next===age) return;
  cancelAnimationFrame(frameId);
  clearFingers(); clearFeeding(); schoolTouch = null;
  bubbles.splice(0).forEach(b=>scene.remove(b.mesh));
  all.splice(0).forEach(s=>{ dropRing(s); s.finger = null; scene.remove(s.obj,s.shade); });
  rings.splice(0).forEach(disposeRipple);
  age = next;
  liveFood = age==='4';
  setWaterLighting();
  aquarium = age==='3' || liveFood;
  empty = age==='5';
  document.body.classList.remove('pond-ready');
  high.castShadow = !aquarium;
  floor.visible = !aquarium;
  if(empty) AquaTank.hide(backdrop);
  else startRoom();
}
if(!empty) startRoom();
window.pool = {showPond:on=>{ water.visible = on && !aquarium; },setAge,
  get aquarium(){ return aquarium; }, get liveFood(){ return liveFood; }, get empty(){ return empty; },
  all,fingers,update,touched,toPool,toScreen,press,slide,release,restart,fit,bloop,addRing,dropRing,ringAll,
  feedAt, get foodCount(){return grains.length;}, get eaten(){return eaten;},
  get ringOn(){ return ringOn; }, set ringOn(v){ ringOn = v; if(!v){ clearFingers(); all.forEach(s=>{ s.finger = null; dropRing(s); }); } },
  get gatherNext(){ return gatherNext; }, set gatherNext(v){ gatherNext = v; },
  get pace(){ return pace; }, set pace(v){ pace = v; },
  get soundOn(){ return soundOn; }, set soundOn(v){ soundOn = v; try{ localStorage.setItem('aquaSound',v?'on':'off'); }catch(e){} },
  get musicOn(){ return musicOn; }, set musicOn(v){ musicOn = v; try{ localStorage.setItem('aquaMusic',v?'on':'off'); }catch(e){} }};
})();
