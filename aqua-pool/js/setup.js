// The common book settings in the top bar: background, menus, full screen, tips, demo, new, speed, sound.
(()=>{
const $ = id=>document.getElementById(id), say = $('say'), words = document.querySelector('#words span');
const pondTips = words.textContent;
const oldDragHelp = $('aqua-drag-help').textContent;
const ringHelp = $('aqua-ring-help').textContent;
const aquariumTips = '🐠 Hold and drag one fish. Tap or slide through open water to lead the school. Use different slots to feed separate groups.';
const liveTips = 'Drop shrimp, worms or dried fish into any slot. Tap a swimmer to see its teeth. Tap water to splash, then tap again to gather.';
const tips = ()=>pool.liveFood ? liveTips : pool.aquarium ? aquariumTips : pondTips;
const read = key=>{ try{ return localStorage.getItem(key); }catch(e){ return null; } };
const keep = (key,value)=>{ try{ localStorage.setItem(key,value); }catch(e){} };

// menus
const MENUS = [['howbtn','how'],['sound','sounds'],['bgbtn','bgs']];
const drop = (btn,list,open)=>{ $(list).hidden = !open; $(btn).setAttribute('aria-expanded',open); };
const closeMenus = ()=>MENUS.forEach(([b,l])=>drop(b,l,false));
MENUS.forEach(([btn,list])=>$(btn).onclick = ()=>{ const open = $(list).hidden; closeMenus(); drop(btn,list,open); });
document.querySelector('canvas').addEventListener('pointerdown',closeMenus);
document.getElementById('aqua-food').addEventListener('pointerdown',closeMenus);
AquaTank.bind(pool.feedAt);

// sound: music and water sounds
function soundButtons(){
  const any = pool.soundOn || pool.musicOn;
  $('sound').dataset.on = any; $('sound').querySelector('i').textContent = any ? '\u{1F50A}' : '\u{1F507}';
  $('music').setAttribute('aria-pressed',pool.musicOn); $('steps').setAttribute('aria-pressed',pool.soundOn);
}
$('music').onclick = ()=>{ pool.musicOn = !pool.musicOn; soundButtons(); };
$('steps').onclick = ()=>{ pool.soundOn = !pool.soundOn; soundButtons(); pool.bloop(); };
soundButtons();

// Each room remembers its own speed. The aquarium uses three closely spaced steps.
const POND_SPEEDS = [['Slow',0.25],['Medium',0.5],['Normal',1],['Fast',2]];
const TANK_SPEEDS = [['Slow',0.7],['Normal',1],['Fast',1.3]];
const speedButton = $('pace');
const speedChoices = ()=>pool.aquarium ? TANK_SPEEDS : POND_SPEEDS;
const speedKey = ()=>pool.liveFood ? 'bigSwimmersSpeed' : pool.aquarium ? 'aquariumSpeed' : 'aquaSpeed';
let speed;
function setSpeed(n){
  const [name,multiplier] = speedChoices()[n];
  speed = n;
  pool.pace = multiplier;
  speedButton.dataset.step = name;
  speedButton.querySelector('strong').textContent = name;
  if(pool.aquarium) speedButton.dataset.swimLevel = n+1;
  else delete speedButton.dataset.swimLevel;
}
function restoreSpeed(){
  const choices = speedChoices(), saved = read(speedKey());
  const selected = choices.findIndex(([name])=>name===saved);
  setSpeed(selected===-1 ? choices.findIndex(([name])=>name==='Normal') : selected);
}
speedButton.onclick = ()=>{
  closeMenus();
  setSpeed((speed+1)%speedChoices().length);
  keep(speedKey(),speedButton.dataset.step);
};

// Guard ring: on, a tap rings a friend; off, every ring goes and all swim freely
function setRing(on){ pool.ringOn = on; $('ring').setAttribute('aria-pressed',on); $('ring').querySelector('strong').textContent = on?'On':'Off'; }
$('ring').onclick = ()=>{ closeMenus(); stopDemo(); setRing(!pool.ringOn); pool.bloop(); };

$('ring-all').onclick = ()=>{
  closeMenus();
  stopDemo();
  setRing(true);
  pool.ringAll();
};

$('sana').onclick = ()=>say.classList.toggle('quiet');
$('new').onclick = ()=>{ closeMenus(); pool.restart(); };

// Demo: a finger shows each touch. Any real touch ends it
const finger = document.createElement('div'); finger.id = 'finger'; finger.textContent = '\u{1F446}'; finger.hidden = true; document.body.append(finger);
let demo = null;
const showFinger = (x,y)=>{ finger.hidden = false; finger.style.left = x+'px'; finger.style.top = y+'px'; };
const point = ([x,y])=>showFinger(...pool.toScreen({x,y}));
const clear = ()=>{ for(let r=0;r<400;r+=20) for(let k=0;k<12;k++){ const x = Math.cos(k)*r, y = Math.sin(k)*r; if(!pool.touched(x,y)) return [x,y]; } return [0,0]; };
const friend = name=>pool.all.find(s=>s.name===name) || pool.all[0];
const tap = gather=>({start(d){ pool.gatherNext = gather; d.at = clear(); pool.press('demo',...d.at); },
  run(d,k){ point(d.at); if(k>0.2){ pool.release('demo'); finger.hidden = k>0.35; } }});
const STEPS = [
  ['\u{1F420} Touch a friend and drag: only that one follows', 4,
    { start(d){ const s = friend('turtle'); d.from = [s.x,s.y]; pool.press('demo',s.x,s.y); },
      run(d,k){ const p = [d.from[0]*(1-k), d.from[1]*(1-k)+120*Math.sin(k*Math.PI)]; pool.slide('demo',...p); point(p); if(k>=1) pool.release('demo'); }}],
  ['\u{1F4A7} Tap the water: everyone goes to the shore', 4, tap(false)],
  ['\u{1F4A7} Tap again: everyone gathers there', 4, tap(true)],
  ['\u{1F90F} Pinch: hold a friend, use a second finger', 4,
    { start(d){ const s = friend('goldfish'); d.s = s; d.startSize = s.size; pool.press('demo',s.x,s.y); pool.press('demo2',s.x+25,s.y); },
      run(d,k){ pool.slide('demo2',d.s.x+25+90*Math.sin(Math.min(1,k*1.2)*Math.PI),d.s.y); point([d.s.x,d.s.y]); if(k>=1){ pool.release('demo2'); pool.release('demo'); d.s.size = d.startSize; } }}],
];
const AQUARIUM_STEPS = [
  ['Hold and drag one fish to move it',STEPS[0][1],STEPS[0][2]],
  ['Tap the water to gather the fish',4,tap(true)],
  ['Slide through open water to lead the whole school',4,{
    start(d){ d.at = clear(); pool.press('demo',...d.at); },
    run(d,k){ const p = [d.at[0]-180*Math.sin(k*Math.PI),d.at[1]+35*Math.sin(2*k*Math.PI)]; pool.slide('demo',...p); point(p); if(k>=1) pool.release('demo'); }
  }],
  STEPS[3],
  ['Pick up a pinch of grains and drop them into an opening',5,{
    start(d){
      const middle = e=>{ const b=e.getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2]; };
      d.start = middle(document.querySelectorAll('.food-box')[1]);
      d.end = middle(document.querySelectorAll('.food-slot')[1]);
      d.fed = false;
    },
    run(d,k){
      const t = Math.min(k*2,1);
      const x = d.start[0]+(d.end[0]-d.start[0])*t;
      const y = d.start[1]+(d.end[1]-d.start[1])*t;
      showFinger(x,y);
      if(t<1) AquaTank.showPinch({x,y},1);
      if(t===1 && !d.fed){ AquaTank.hidePinch(); AquaTank.demoDrop(); d.fed=true; }
      if(k>0.59) finger.hidden=true;
    },
  }],
];
const LIVE_STEPS = [...STEPS,
  ['Tap a swimmer to see its teeth',3,{
    start(d){ const s=friend('baby-great-white-shark'); d.at=[s.x,s.y]; pool.press('demo',...d.at); pool.release('demo'); },
    run(d,k){ point(d.at); if(k>.3) finger.hidden=true; },
  }],
  ['Take worms to a feeding slot. Watch a swimmer catch its food.',7,AQUARIUM_STEPS.at(-1)[2]],
];
const demoSteps = ()=>pool.liveFood ? LIVE_STEPS : pool.aquarium ? AQUARIUM_STEPS : STEPS;
function stopDemo(){
  if(!demo) return;
  cancelAnimationFrame(demo.frame);
  if(demo.s) demo.s.size = demo.startSize;
  demo = null;
  pool.release('demo2'); pool.release('demo'); pool.gatherNext = false;
  finger.hidden = true; AquaTank.hidePinch(); words.textContent = tips(); say.classList.remove('demoing');
  $('demo').setAttribute('aria-pressed',false); $('demo').querySelector('b').textContent = 'Demo';
}
function step(n){
  const steps = demoSteps();
  if(n>=steps.length){ stopDemo(); return; }
  demo.n = n; demo.time = 0; words.textContent = steps[n][0]; steps[n][2].start(demo);
}
function play(now){
  if(!demo) return;
  const [,seconds,act] = demoSteps()[demo.n];
  demo.time += Math.min(0.1,Math.max(0,(now-demo.last)/1000)); demo.last = now;
  act.run(demo,Math.min(1,demo.time/seconds));
  if(demo.time>=seconds) step(demo.n+1);
  if(demo) demo.frame = requestAnimationFrame(play);
}
$('demo').onclick = ()=>{
  if(demo){ stopDemo(); return; }
  closeMenus(); setRing(false); pool.restart(); say.classList.remove('quiet'); say.classList.add('demoing');
  $('demo').setAttribute('aria-pressed',true); $('demo').querySelector('b').textContent = 'Stop';
  demo = {last:performance.now()}; step(0); demo.frame = requestAnimationFrame(play);
};
document.addEventListener('pointerdown',e=>{ if(!e.target.closest('#demo')) stopDemo(); },true);

// background: the pond, a scene from the books, or the child's own picture (kept in the app for every book)
const SCENES = {pondbg:null, meadow:'../giant-robot/assets/meadow.webp', house:'../giant-robot/assets/background.png', space:'../assets/space-sky.jpg'};
function show(src){
  const scene = $('scene');
  scene.hidden = pool.empty || (!pool.aquarium && !src);
  scene.style.backgroundImage = src ? 'url('+JSON.stringify(src)+')' : '';
  pool.showPond(!src);
  if(pool.aquarium) pool.fit();
}
function scenePick(name){ show(SCENES[name]); Object.keys(SCENES).forEach(n=>$(n).setAttribute('aria-pressed',n===name)); }
let pictures = [], chosen = null;
const sceneKey = ()=>pool.liveFood ? 'aquaBigSwimmersScene' : pool.aquarium ? 'aquaAquariumScene' : 'aquaScene';
const vault = new Promise(done=>{
  try{
    const open = indexedDB.open('sana-pictures',1);
    open.onupgradeneeded = ()=>open.result.createObjectStore('pictures',{keyPath:'id'});
    open.onsuccess = ()=>done(open.result); open.onerror = ()=>done(null);
  }catch(e){ done(null); }
});
async function store(mode,work){
  const db = await vault; if(!db) return false;
  return new Promise(done=>{
    try{ const t = db.transaction('pictures',mode), r = work(t.objectStore('pictures'));
      t.oncomplete = ()=>done(r.result===undefined ? true : r.result); t.onerror = t.onabort = ()=>done(false); }catch(e){ done(false); }
  });
}
const mark = ()=>document.querySelectorAll('#mine .pic').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.id===chosen));
function usePicture(p){ chosen = p.id; show(p.src); Object.keys(SCENES).forEach(n=>$(n).setAttribute('aria-pressed',false)); mark(); keep(sceneKey(),'pic:'+p.id); }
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
      if(chosen===p.id){ chosen = null; scenePick('pondbg'); keep(sceneKey(),'pondbg'); }
    };
    item.append(pick,bin); $('mine').append(item);
  });
  mark();
}
$('file').onchange = e=>{
  const f = e.target.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = ()=>{ // made smaller first, so that it takes little room
    const img = new Image();
    img.onload = async ()=>{
      const k = Math.min(1,1600/Math.max(img.width,img.height)), c = document.createElement('canvas');
      c.width = img.width*k; c.height = img.height*k; c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      const p = {id:Date.now(), src:c.toDataURL('image/jpeg',0.82)};
      const saved = await store('readwrite',s=>s.put(p));
      pictures.push(p); listPictures(); usePicture(p); closeMenus();
      if(!saved) alert('This device could not save the picture. It stays only until you close the app.');
    };
    img.src = r.result;
  };
  r.readAsDataURL(f); e.target.value = '';
};
Object.keys(SCENES).forEach(n=>$(n).onclick = ()=>{ chosen = null; scenePick(n); mark(); keep(sceneKey(),n); closeMenus(); });
function restoreScene(){
  if(pool.empty) { show(null); return; }
  const kept = read(sceneKey()), p = pictures.find(o=>'pic:'+o.id===kept);
  if(p) usePicture(p);
  else { chosen = null; scenePick(kept in SCENES ? kept : 'pondbg'); mark(); }
}
function paintRoom(){
  const {aquarium,liveFood} = pool;
  words.textContent = tips();
  $('pondbg').textContent = aquarium ? '🌿 Aquarium' : '💧 Pond';
  $('aqua-water-tap').textContent = aquarium && !liveFood ? '💧 Tap the water: free fish gather at your tap' : '💧 Tap the water: free friends swim away from the splash';
  $('aqua-water-repeat').textContent = aquarium && !liveFood ? '💧 Tap another spot to move the school there. Hold and slide to lead it.' : '💧 Tap again: everyone gathers where you tap; hold and slide to lead them all';
  $('aqua-food-help').hidden = !aquarium || liveFood;
  $('aqua-live-food-help').hidden = !liveFood;
  $('aqua-ring-help').textContent = aquarium
    ? '⭕ Ring On: tap a fish to ring it. Hold its ring to see just that fish up close. Lift to return to the tank. Tap its body again to release the ring.'
    : ringHelp;
  $('aqua-speed-help').textContent = aquarium ? '💨 Speed: Slow, Normal, Fast' : '💨 Speed: Slow, Medium, Normal, Fast';
  restoreSpeed();
  $('aqua-drag-help').textContent = aquarium
    ? '🐠 Touch and hold a fish, then slide to move that fish. Slide through open water to lead the whole school.'
    : oldDragHelp;
  restoreScene();
}
document.addEventListener('aqua-age-change',e=>{
  stopDemo(); closeMenus(); setRing(false);
  pool.setAge(e.detail);
  paintRoom();
});
paintRoom();
(async()=>{
  pictures = await store('readonly',s=>s.getAll()) || [];
  listPictures();
  restoreScene();
})();
})();
