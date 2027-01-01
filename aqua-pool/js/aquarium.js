// Align the invisible play targets with the jars and openings in the tank photograph.
const AquaTank = (() => {
  const PHOTO_W = 1672, PHOTO_H = 941;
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
  const falling = new Map();
  let chosen = null, drag = null, feed = null;

  function layout(w,h,stageTop,backdrop){
    const portrait = w<h;
    // A narrower crop keeps all three feeding stations within reach on a phone.
    const scale = portrait ? Math.min(w/906,h/702) : Math.min(w/PHOTO_W,h/(PHOTO_H*0.79));
    const width = PHOTO_W*scale, height = PHOTO_H*scale;
    const left = portrait ? w/2-1010*scale : (w-width)/2;
    const top = Math.max((h-height)/2,3-93*scale);
    const waterline = top+331*scale;
    const x = Math.max(3,left+80*scale);
    const right = Math.min(w-3,left+1592*scale);
    const wet = {x,y:waterline,width:right-x,height:Math.min(h-4,top+769*scale)-waterline};
    if(!art.hasAttribute('src')) art.src = 'assets/acrylic-feeding-tank.webp';
    art.hidden = false;
    Object.assign(art.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
    backdrop.classList.add('aqua-tank-scene');
    board.hidden = false;
    const bounds = (el,point,pw,ph)=>{
      const maxHeight = 79*scale;
      Object.assign(el.style,{
        left:(left+point[0]*scale)+'px',
        top:(stageTop+top+point[1]*scale)+'px',
        width:Math.max(36,pw*scale)+'px',
        height:Math.min(maxHeight,Math.max(26,ph*scale))+'px',
      });
    };
    boxes.forEach((el,i)=>bounds(el,jarPixels[i],149,91));
    slots.forEach((el,i)=>bounds(el,slotPixels[i],165,51));
    return wet;
  }

  function select(box){
    chosen = box;
    boxes.forEach(b=>b.setAttribute('aria-pressed',String(b===box)));
    slots.forEach(slot=>slot.classList.toggle('ready',Boolean(box)));
    if(!box){ ghost.hidden = true; return; }
    ghost.dataset.food = boxes.indexOf(box);
    const b = box.getBoundingClientRect();
    showPinch({x:b.left+b.width/2,y:b.top+b.height*0.24});
    status.textContent = 'Pellets picked up. Drop them through any slot.';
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
    if(board.hidden || !slot) return;
    const b = slot.getBoundingClientRect(), i = slots.indexOf(slot);
    const x = b.left+b.width/2, y = b.top+b.height*0.63;
    const waterTop = document.getElementById('pool-canvas').getBoundingClientRect().top;
    const fall = Math.max(0,waterTop-y);
    const sink = feed(x,food);
    pinch.forEach(([dx,dy],index)=>{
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
      ],{duration:235+fall*1.45,delay:index*21,fill:'both'});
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
    status.textContent = 'Grains dropped through slot '+(i+1)+'.';
    select(null);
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
      else status.textContent = 'Touch a jar to pick up grains first.';
    }));
    document.getElementById('pool-canvas').addEventListener('pointerdown',()=>{ if(chosen && !drag) select(null); });
  }
  function resetDrag(){ done(); select(null); }
  return {layout,hide,bind,reset,showPinch,hidePinch:()=>{ghost.hidden=true;},demoDrop:()=>releaseGrains(slots[1],1)};
})();
