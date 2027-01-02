// Align the invisible play targets with the jars and openings in the tank photograph.
const AquaTank = (() => {
  const art = document.getElementById('aqua-tank-art');
  const board = document.getElementById('aqua-food');
  const boxes = [...board.querySelectorAll('.food-box')];
  const slots = [...board.querySelectorAll('.food-slot')];
  const status = document.getElementById('aqua-feed-status');
  const ghost = document.getElementById('aqua-food-ghost');
  const jarPixels = [[666,143],[1006,143],[1340,143]];
  const slotPixels = [[662,225],[1011,225],[1358,225]];
  const pinch = Array.from({length:46},(_,i)=>{
    const angle = i*2.39996, radius = Math.sqrt(i)*2.15;
    return [Math.cos(angle)*radius,Math.sin(angle)*radius*0.72];
  });
  const livePortion = [[-10,1],[9,-4],[2,8],[-1,-8]];
  const foodNames = ['shrimp','feeding worms','dried fish food'];
  const directions = ['left','middle','right'];
  const falling = new Map();
  let chosen = null, drag = null, feed = null, live = false;

  const floor = document.createElement('canvas');
  let view;
  // The crops fill the playroom while retaining the same tank and lid on phones.
  const tanks = [
    {file:'acrylic-feeding-tank.webp',lid:{x:66,y:88,width:1548,height:243},feederHeight:166,
      tankFloor:{x:80,y:331,width:1512,height:458},jars:jarPixels,slots:slotPixels},
    {file:'acrylic-three-feeder-tank.webp',lid:{x:66,y:72,width:1548,height:259},feederHeight:214,
      tankFloor:{x:80,y:331,width:1512,height:458},jars:[[522,151],[928,151],[1345,151]],
      slots:[[527,249],[932,249],[1342,249]],slotWidths:[276,276,290],slotHeight:60},
  ];
  for(const tank of tanks){
    tank.photo = new Image();
    tank.photo.onload = () => { tank.ready = true; if(view?.tank===tank) paint(); };
    tank.photo.onerror = () => { tank.ready = true; };
  }

  function paint() {
    const {w,h,waterline,deck,custom,tank} = view;
    const {photo,lid,feederHeight,tankFloor} = tank;
    const density = Math.min(devicePixelRatio,2);
    art.width = Math.ceil(w*density);
    art.height = Math.ceil(h*density);
    const brush = art.getContext('2d');
    brush.setTransform(density,0,0,density,0,0);

    const water = brush.createLinearGradient(0,waterline,0,h);
    water.addColorStop(0,'#06485f');
    water.addColorStop(.7,'#086987');
    water.addColorStop(1,'#11738a');
    if(!custom){
      brush.fillStyle = water;
      brush.fillRect(0,waterline,w,h-waterline);
    }
    brush.fillStyle = '#303d3f';
    brush.fillRect(0,0,w,waterline);
    if(!photo.naturalWidth) return;

    // Give the jars their natural proportions where height permits, and use
    // a shallower rim on wide screens to leave more room below the lid.
    brush.drawImage(photo,lid.x,lid.y,lid.width,feederHeight,0,0,w,deck);
    brush.drawImage(photo,lid.x,lid.y+feederHeight,lid.width,lid.height-feederHeight,0,deck,w,waterline-deck);

    // Keep the rock, plant and gravel proportions at every aspect ratio.
    // Taller screens gain open water above the planted floor.
    const pictureHeight = Math.min(w*tankFloor.height/tankFloor.width,(h-waterline)/.86);
    const floorTop = Math.max(waterline,h-pictureHeight);
    const floorHeight = h-floorTop;
    floor.width = art.width;
    floor.height = Math.ceil(floorHeight*density);
    const floorBrush = floor.getContext('2d');
    floorBrush.setTransform(density,0,0,density,0,0);
    floorBrush.drawImage(photo,tankFloor.x,tankFloor.y,tankFloor.width,tankFloor.height,0,floorHeight-pictureHeight,w,pictureHeight);
    const blend = floorBrush.createLinearGradient(0,0,0,Math.max(1,Math.min(floorHeight*.8,custom?floorHeight*.78:Math.max(16,floorHeight*.19))));
    blend.addColorStop(0,'transparent');
    blend.addColorStop(1,'#fff');
    floorBrush.globalCompositeOperation = 'destination-in';
    floorBrush.fillStyle = blend;
    floorBrush.fillRect(0,0,w,floorHeight);
    brush.drawImage(floor,0,floorTop,w,floorHeight);
  }

  function layout(w,h,stageTop,backdrop,liveFood=false){
    live = liveFood;
    const tank = tanks[Number(live)];
    const {lid,feederHeight,photo} = tank;
    const scale = w/lid.width;
    const waterline = Math.round(Math.min(lid.height*scale,h*(live ? .35 : .33)));
    const deck = Math.min(feederHeight*scale,waterline*.83);
    const custom = Boolean(backdrop.style.backgroundImage);
    if(!view || view.w!==w || view.h!==h || view.custom!==custom || view.tank!==tank){
      view = {w,h,waterline,deck,custom,tank};
      paint();
    }
    if(!photo.hasAttribute('src')) photo.src = 'assets/'+tank.file;
    art.hidden = false;
    backdrop.classList.add('aqua-tank-scene');
    board.hidden = false;
    board.classList.toggle('live-food',live);
    ghost.classList.toggle('live-food',live);
    const bounds = (el,position,pw,ph)=>{
      el.hidden = !position;
      if(!position) return;
      const [x,y] = position;
      Object.assign(el.style,{
        left:((x-lid.x)*scale)+'px',
        top:(stageTop+(y-lid.y)*deck/feederHeight)+'px',
        width:Math.max(36,pw*scale)+'px',
        height:(live ? Math.max(26,ph*deck/feederHeight) : Math.min(79,Math.max(26,ph))*deck/feederHeight)+'px',
      });
    };
    boxes.forEach((el,i)=>{
      el.dataset.food = i;
      bounds(el,tank.jars[i],live ? 224 : 149,live ? 122 : 91);
      if(!el.hidden) el.setAttribute('aria-label','Pick up '+(live ? foodNames[i] : ['red pellets','green pellets','golden pellets'][i]));
    });
    slots.forEach((el,i)=>{
      bounds(el,tank.slots[i],tank.slotWidths?.[i] ?? 165,tank.slotHeight ?? 51);
      el.setAttribute('aria-label',live ? 'Drop food through the '+directions[i]+' slot' : 'Drop grains through slot '+['one','two','three'][i]);
    });
    return {x:0,y:waterline,width:w,height:h-waterline};
  }

  function select(box){
    chosen = box;
    boxes.forEach(b=>b.setAttribute('aria-pressed',String(b===box)));
    slots.forEach(slot=>slot.classList.toggle('ready',Boolean(box)));
    if(!box){ ghost.hidden = true; return; }
    if(live) box.querySelector('.jar-swimmers')?.getAnimations().forEach(animation=>animation.cancel());
    ghost.dataset.food = boxes.indexOf(box);
    const b = box.getBoundingClientRect();
    showPinch({x:b.left+b.width/2,y:b.top+b.height*0.24});
    status.textContent = live ? 'Picked up '+foodNames[boxes.indexOf(box)]+'. Drop it through any feeding slot.'
      : 'Pellets picked up. Drop them through any slot.';
  }
  function done(){
    if(drag){
      drag.points.forEach((_,id)=>{
        if(drag.box.hasPointerCapture(id)) drag.box.releasePointerCapture(id);
      });
    }
    drag = null;
    ghost.hidden = true;
    slots.forEach(slot=>slot.classList.remove('near'));
  }
  function reset(){
    done(); select(null); status.textContent = '';
    for(const jar of board.querySelectorAll('.jar-swimmers')){
      jar.getAnimations().forEach(animation=>animation.cancel());
    }
    for(const [grain,animation] of falling){
      animation.cancel();
      grain.remove();
    }
    falling.clear();
  }
  function hide(backdrop){
    board.hidden = true;
    art.hidden = true;
    backdrop.classList.remove('aqua-tank-scene');
    reset();
  }

  function releaseGrains(slot,food){
    if(board.hidden || !slot || slot.hidden) return;
    const b = slot.getBoundingClientRect(), i = slots.indexOf(slot);
    const x = b.left+b.width/2, y = b.top+b.height*0.63;
    const waterTop = document.getElementById('pool-canvas').getBoundingClientRect().top;
    const fall = Math.max(0,waterTop-y);
    const serving = live ? livePortion : pinch;
    const sink = feed(x,food,i,serving.length);
    serving.forEach(([dx,dy],index)=>{
      const grain = document.createElement('span');
      grain.className = 'aqua-granule aqua-falling-granule';
      grain.dataset.food = food;
      const startX = x+dx*0.50, endX = startX+dx*0.32;
      grain.style.left = startX+'px';
      grain.style.top = y+'px';
      board.append(grain);
      const animation = grain.animate([
        {transform:'translate(0,'+dy*0.22+'px)',opacity:0.88},
        {transform:'translate(0,'+fall*0.28+'px)',opacity:0,offset:0.48},
        {transform:'translate('+(endX-startX)*0.65+'px,'+fall*0.65+'px)',opacity:0,offset:0.75},
        {transform:'translate('+(endX-startX)*0.76+'px,'+fall*0.77+'px)',opacity:1,offset:0.85},
        {transform:'translate('+(endX-startX)+'px,'+fall+'px)',opacity:1},
      ],{duration:235+fall*1.45,delay:index*(live ? 125 : 21),fill:'both'});
      falling.set(grain,animation);
      animation.finished.then(()=>{
        if(!board.hidden && falling.has(grain)){
          const current = slot.getBoundingClientRect();
          sink(current.left+current.width/2+(endX-x),index);
        }
      },()=>{}).finally(()=>{
        falling.delete(grain);
        grain.remove();
      });
    });
    select(null);
    if(live){
      const jar = boxes[food].querySelector('.jar-swimmers');
      if(jar && !matchMedia('(prefers-reduced-motion: reduce)').matches){
        jar.animate([{opacity:0.7},{opacity:1}],{duration:420,easing:'ease-out'});
      }
      status.textContent = 'Dropped '+foodNames[food]+' through the '+directions[i]+' slot. The jar refilled.';
    }else status.textContent = 'Grains dropped through slot '+(i+1)+'.';
  }
  pinch.forEach(([x,y])=>{
    const grain = document.createElement('span');
    grain.className = 'aqua-granule';
    grain.style.left = x+'px';
    grain.style.top = y+'px';
    ghost.append(grain);
  });

  const center = points=>{
    let x=0,y=0;
    points.forEach(point=>{ x+=point.x; y+=point.y; });
    return {x:x/points.size,y:y/points.size};
  };
  function nearbySlot({x,y}){
    return slots.find(slot=>{
      if(slot.hidden) return false;
      const b = slot.getBoundingClientRect();
      return x>=b.left-10 && x<=b.right+10 && y>=b.top-6 && y<=b.bottom+14;
    });
  }
  function showPinch(point,food){
    if(food!==undefined) ghost.dataset.food = food;
    ghost.style.left = point.x+'px';
    ghost.style.top = (point.y-9)+'px';
    ghost.hidden = false;
  }

  function bind(onFeed){
    feed = onFeed;
    boxes.forEach(box=>{
      box.addEventListener('pointerdown',e=>{
        if(e.button!==0 || drag && drag.box!==box) return;
        if(!drag){
          select(box);
          drag = {box,points:new Map(),origin:{x:e.clientX,y:e.clientY},last:null,moved:false};
        }
        drag.points.set(e.pointerId,{x:e.clientX,y:e.clientY});
        box.setPointerCapture(e.pointerId);
        showPinch(center(drag.points));
      });
      box.addEventListener('pointermove',e=>{
        if(!drag?.points.has(e.pointerId)) return;
        drag.points.set(e.pointerId,{x:e.clientX,y:e.clientY});
        const point = center(drag.points);
        if(!drag.moved && Math.hypot(point.x-drag.origin.x,point.y-drag.origin.y)<7) return;
        drag.moved = true;
        drag.last = point;
        showPinch(point);
        const target = nearbySlot(point);
        slots.forEach(slot=>slot.classList.toggle('near',slot===target));
      });
      box.addEventListener('pointerup',e=>{
        if(!drag?.points.has(e.pointerId)) return;
        drag.points.delete(e.pointerId);
        if(drag.points.size) return;
        const point = {x:e.clientX,y:e.clientY};
        const moved = drag.moved || Math.hypot(point.x-drag.origin.x,point.y-drag.origin.y)>=7;
        const slot = moved && (nearbySlot(point) || (drag.last && nearbySlot(drag.last)));
        done();
        if(slot) releaseGrains(slot,boxes.indexOf(box));
        else select(box);
      });
      box.addEventListener('pointercancel',resetDrag);
      box.addEventListener('click',e=>{ if(e.detail===0) select(box); });
    });
    document.addEventListener('pointerdown',e=>{
      if(e.pointerType!=='touch' || !drag || drag.points.size!==1 || e.target===drag.box) return;
      const point = center(drag.points);
      if(Math.hypot(e.clientX-point.x,e.clientY-point.y)>72) return;
      drag.points.set(e.pointerId,{x:e.clientX,y:e.clientY});
      drag.box.setPointerCapture(e.pointerId);
      e.stopPropagation();
    },true);
    slots.forEach(slot=>slot.addEventListener('click',()=>{
      if(chosen) releaseGrains(slot,boxes.indexOf(chosen));
      else status.textContent = live ? 'Choose a food jar first.' : 'Touch a jar to pick up grains first.';
    }));
    document.getElementById('pool-canvas').addEventListener('pointerdown',()=>{ if(chosen && !drag) select(null); });
  }
  function resetDrag(){ done(); select(null); }
  return {get ready(){ return Boolean(view?.tank.ready); },layout,hide,bind,reset,showPinch,hidePinch:()=>{ghost.hidden=true;},demoDrop:()=>releaseGrains(slots[1],1)};
})();
