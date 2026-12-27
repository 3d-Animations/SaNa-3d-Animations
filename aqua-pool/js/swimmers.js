// Every swimmer is our own 3D model, drawn here. Each faces +x; z is up, towards the child.
// makeSwimmers() gives [{name, obj, len, wide, tilt, speed, animate(t,swim), ...}]
function makeSwimmers(){
const T = THREE, PI = Math.PI;
let seed = 11; const rnd = ()=>(seed = (seed*16807)%2147483647)/2147483647; // same patterns every time
const mat = (color,extra)=>new T.MeshStandardMaterial(Object.assign({color,roughness:0.45,metalness:0.05},extra));
const ball = (parent,color,rx,ry,rz,x=0,y=0,z=0,extra)=>{ const m = new T.Mesh(new T.SphereGeometry(1,24,18),mat(color,extra));
  m.scale.set(rx,ry,rz); m.position.set(x,y,z); parent.add(m); return m; };
function eye(parent,x,y,z,r){ ball(parent,'#fff',r,r,r,x,y,z); ball(parent,'#111',r*0.62,r*0.62,r*0.62,x+r*0.3,y+Math.sign(y||1)*r*0.25,z+r*0.55);
  ball(parent,'#fff',r*0.18,r*0.18,r*0.18,x+r*0.55,y+Math.sign(y||1)*r*0.2,z+r*1.05); }
// a skin picture: across = tail (left) to nose (right), down = round the body
function skin(paint){ const c = document.createElement('canvas'); c.width = 512; c.height = 256; paint(c.getContext('2d'),512,256);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.encoding = T.sRGBEncoding; return t; }
const fill = (g,color,w,h)=>{ g.fillStyle = color; g.fillRect(0,0,w,h); };
function blob(g,color,x,y,r){ g.fillStyle = color;
  for(const yy of [y-256,y,y+256]){ g.beginPath(); for(let i=0;i<=14;i++){ const a = i/14*PI*2, k = r*(0.75+0.45*Math.abs(Math.sin(i*2.3+x)));
    g.lineTo(x+Math.cos(a)*k*1.3, yy+Math.sin(a)*k); } g.fill(); } }
function scales(g,line,size,from=0,to=440){ g.strokeStyle = line; g.lineWidth = Math.max(1.5,size/9);
  for(let x=from,n=0;x<to;x+=size*0.75,n++) for(let y=-(n%2)*size/2;y<256;y+=size){ g.beginPath(); g.arc(x,y+size/2,size/2,-PI/2,PI/2); g.stroke(); } }

// a fish body: wide = half width, high = half height at each place along it (u: 0 tail, 1 nose)
function body(len,wide,high,texture){
  const NU = 40, NV = 28, pos = [], uv = [], index = [];
  for(let i=0;i<=NU;i++){ const u = i/NU;
    for(let j=0;j<=NV;j++){ const a = j/NV*PI*2; // a=0 is the back, on top
      pos.push((u-0.5)*len, Math.sin(a)*wide(u), Math.cos(a)*high(u)); uv.push(u,1-j/NV); } }
  for(let i=0;i<NU;i++) for(let j=0;j<NV;j++){ const a = i*(NV+1)+j, b = a+NV+1; index.push(a,a+1,b, b,a+1,b+1); }
  const g = new T.BufferGeometry(); g.setIndex(index);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return new T.Mesh(g,mat('#fff',{map:texture,side:T.DoubleSide}));
}
// a flat fin from points; see-through like a real one, with thin rays
function fin(points,color,opacity=0.85){
  const s = new T.Shape(); s.moveTo(...points[0]);
  for(let i=1;i<points.length;i+=2) s.quadraticCurveTo(...points[i],...points[(i+1)%points.length]);
  const m = new T.Mesh(new T.ShapeGeometry(s,10),mat(color,{side:T.DoubleSide,transparent:true,opacity}));
  const tips = []; points.forEach((p,i)=>{ if(i && i%2===0) tips.push(0,0,0.4, p[0]*0.9,p[1]*0.9,0.4); });
  const rays = new T.BufferGeometry(); rays.setAttribute('position',new T.Float32BufferAttribute(tips,3));
  m.add(new T.LineSegments(rays,new T.LineBasicMaterial({color:'#000',transparent:true,opacity:0.18})));
  return m;
}
const smooth = (u,list)=>{ // value along the body from [u,value] pairs
  for(let i=1;i<list.length;i++) if(u<=list[i][0]){ const [a,va] = list[i-1], [b,vb] = list[i], k = (u-a)/(b-a); return va+(vb-va)*k*k*(3-2*k); }
  return list[list.length-1][1]; };

function fish(o){
  const L = o.len, W = u=>smooth(u,[[0,3],[0.1,o.w*0.28],[0.62,o.w],[0.82,o.w*0.85],[0.95,o.w*0.5],[1,1]]);
  const H = u=>smooth(u,o.high || [[0,5],[0.1,o.h*0.3],[0.55,o.h],[0.82,o.h*0.8],[0.95,o.h*0.45],[1,1]]);
  const group = new T.Group(), skinMesh = body(L,W,H,skin(o.paint)); group.add(skinMesh);
  const base = skinMesh.geometry.attributes.position.array.slice();
  const parts = []; // things that wag along with the body: [object, x]
  const add = (m,x,y=0,z=0)=>{ m.position.set(x,y,z); group.add(m); parts.push([m,x,y]); return m; };
  // tail: stands up from the body, so it shows from the side and, leaning, from above
  const s = o.tail || 1, t = L*0.24*s;
  const tail = add(fin([[t*0.15,0],[-t*0.2,t*0.45],[-t,t*0.62*(o.tailHigh||1)],[-t*0.7,t*0.15],[-t*(o.fork??0.55),0],[-t*0.7,-t*0.15],[-t,-t*0.62*(o.tailHigh||1)],[-t*0.2,-t*0.45]],o.fin),-L*0.47);
  tail.rotation.x = PI*0.32;
  o.fins(group,add,H,W,fin);
  for(const side of [-1,1]){
    eye(group,L*0.36,side*W(0.86)*0.88,H(0.86)*0.35,o.eye||L*0.028);
    const p = fin([[0,0],[-L*0.02,L*0.11],[-L*0.15,L*0.13],[-L*0.1,L*0.05],[-L*0.08,0]],o.fin,0.75);
    p.scale.y = side; p.userData.flap = side; add(p,L*0.19,side*W(0.69)*0.85,-H(0.69)*0.25);
  }
  if(o.more) o.more(group,add,H,W,ball);
  const wave = (x,phase,amp)=>{ const back = 0.5-x/L; return Math.sin(phase-back*4.2)*amp*back*back*L; };
  let phase = rnd()*6;
  return {name:o.name, obj:group, len:L, wide:o.reach||o.w*1.4, tilt:o.tilt, speed:o.speed, animate(dt,swim){
    phase += dt*(3+swim*9);
    const amp = 0.06+swim*0.07, p = skinMesh.geometry.attributes.position, a = p.array;
    for(let i=0;i<a.length;i+=3) a[i+1] = base[i+1]+wave(base[i],phase,amp);
    p.needsUpdate = true;
    for(const [m,x,y] of parts){ m.position.y = y+wave(x,phase,amp);
      if(m.userData.flap) m.rotation.z = m.userData.flap*Math.sin(phase*0.8)*0.3;
      else m.rotation.z = Math.atan((wave(x+3,phase,amp)-wave(x-3,phase,amp))/6)*(x<0?1.3:1); }
  }};
}
// a fin standing up along the back (or hanging below the belly when high is negative)
const crest = (add,fin,color,from,to,base,high,opacity)=>{ const len = to-from;
  const m = fin([[0,0],[len*0.55,high*0.15],[len,0],[len*0.55,high*1.1],[len*0.02,high],[-len*0.12,high*0.3]],color,opacity);
  m.rotation.x = PI/2; return add(m,from,0,base); };

const koi = (name,len,patches,speed)=>fish({name,len,w:len*0.13,h:len*0.125,fin:'#f3ead9',tilt:0.3,speed,
  paint(g,w,h){ fill(g,'#fbf7ee',w,h); patches.forEach(([c,x,y,r])=>blob(g,c,x,y,r)); scales(g,'#00000018',26); },
  fins(group,add,H,W,fin){ crest(add,fin,'#f3ead9',-len*0.18,len*0.14,H(0.5)*0.9,len*0.09,0.8); },
  more(group,add,H,W){ for(const side of [-1,1]){ const b = new T.Mesh(new T.CylinderGeometry(len*0.006,len*0.002,len*0.09,6),mat('#e8d3b0'));
    b.rotation.z = -PI/2+side*0.5; add(b,len*0.51,side*len*0.04,-2); } } });
const RED = '#e8401f', BLACK = '#1d1a1c', ORANGE = '#f5851f';

const arowana = fish({name:'arowana',len:300,w:30,h:40,fin:'#b9a34a',tilt:0.6,speed:0.9,tail:0.95,fork:1.05,eye:9,reach:55,
  high:[[0,7],[0.12,20],[0.55,40],[0.85,34],[0.96,20],[1,4]],
  paint(g,w,h){ const c = g.createLinearGradient(0,0,0,h); [[0,'#6f6a2e'],[0.25,'#c9ab45'],[0.5,'#f2e3a0'],[0.75,'#c9ab45'],[1,'#6f6a2e']].forEach(s=>c.addColorStop(...s));
    fill(g,c,w,h); scales(g,'#5a4a1299',38,0,400); g.strokeStyle = '#5a4a12'; g.lineWidth = 6; g.beginPath(); g.moveTo(410,0); g.quadraticCurveTo(370,128,410,256); g.stroke(); },
  fins(group,add,H,W,fin){ crest(add,fin,'#a68f3c',-140,-40,22,34,0.9); crest(add,fin,'#a68f3c',-140,-10,-22,-34,0.9); },
  more(group,add){ for(const side of [-1,1]){ const b = new T.Mesh(new T.CylinderGeometry(1.8,0.6,30,6),mat('#8d7a2e'));
    b.rotation.z = -PI/2+side*0.45; add(b,160,side*9,6); } } });

const gold = fish({name:'goldfish',len:165,w:22,h:30,fin:'#ff9a3c',tilt:0.65,speed:1.15,tail:1.25,
  paint(g,w,h){ const c = g.createLinearGradient(0,0,0,h); [[0,'#e2540c'],[0.3,'#ff8a1f'],[0.5,'#ffd9a0'],[0.7,'#ff8a1f'],[1,'#e2540c']].forEach(s=>c.addColorStop(...s));
    fill(g,c,w,h); scales(g,'#b8420955',24); blob(g,'#ffb52e',300,30,34); },
  fins(group,add,H,W,fin){ crest(add,fin,'#ff8a2a',-35,30,26,28); crest(add,fin,'#ff9a3c',-48,-14,-18,-20); } });

const flower = fish({name:'flowerhorn',len:215,w:30,h:62,fin:'#c94a78',tilt:0.95,speed:0.85,tail:0.95,tailHigh:1.15,fork:1.15,eye:9,reach:68,
  high:[[0,9],[0.14,27],[0.45,60],[0.7,62],[0.88,44],[0.97,22],[1,3]],
  paint(g,w,h){ fill(g,'#e8456a',w,h); blob(g,'#f27a94',300,70,50); blob(g,'#f27a94',300,190,50); scales(g,'#8c1c4466',22,0,370);
    for(let i=0;i<150;i++){ g.fillStyle = i%3? '#bfe6ff' : '#7ab8ff'; g.beginPath(); g.arc(30+rnd()*330,rnd()*256,2+rnd()*2.5,0,7); g.fill(); }
    for(const y of [64,192]) for(let x=60;x<380;x+=38) blob(g,'#1d1a2c',x,y,11); },
  fins(group,add,H,W,fin){ crest(add,fin,'#a4579b',-92,20,42,44,0.9); crest(add,fin,'#a4579b',-92,-6,-40,-40,0.9); },
  more(group,add){ const hump = new T.Group(); ball(hump,'#ff4f74',40,27,33,0,0,0,{roughness:0.3});
    for(let i=0;i<46;i++){ const a = rnd()*PI*2, b = rnd()*1.3; ball(hump,'#ff8da6',4,4,4,Math.cos(a)*Math.sin(b)*38,Math.sin(a)*Math.sin(b)*26,Math.cos(b)*31); }
    add(hump,62,0,42); ball(group,'#d9355a',13,10,8,104,0,-6); } });

const angel = (name,speed)=>fish({name,len:92,w:10,h:42,fin:'#e8e2c4',tilt:1.3,speed,tail:1.2,fork:0.9,eye:6,reach:44,
  high:[[0,7],[0.12,15],[0.5,44],[0.75,32],[0.95,12],[1,2]],
  paint(g,w,h){ fill(g,'#f1efdc',w,h); blob(g,'#f6d977',420,0,60); g.fillStyle = '#23222a';
    for(const [x,wd] of [[60,26],[190,46],[330,40],[440,16]]) g.fillRect(x,0,wd,h); },
  fins(group,add,H,W,fin){
    crest(add,fin,'#d8d2b8',-34,16,30,58,0.9); crest(add,fin,'#d8d2b8',-34,16,-30,-58,0.9);
    for(const z of [-1,1]){ const f = fin([[0,0],[-20,z*-6],[-70,z*-34],[-30,z*-2],[0,z*-3]],'#2b2a33',0.8); f.rotation.x = PI/2; add(f,14,0,z*30); } } });

const tetra = (name,speed)=>fish({name,len:62,w:7.5,h:10,fin:'#cfe8ee',tilt:0.6,speed,eye:3.4,reach:22,
  paint(g,w,h){ const c = g.createLinearGradient(0,0,0,h); [[0,'#48707c'],[0.5,'#e8f6f8'],[1,'#48707c']].forEach(s=>c.addColorStop(...s)); fill(g,c,w,h);
    g.fillStyle = '#27c4f5'; g.fillRect(40,44,420,24); g.fillRect(40,188,420,24); g.fillStyle = '#e8503a'; g.fillRect(20,78,190,20); g.fillRect(20,158,190,20); },
  fins(group,add,H,W,fin){ crest(add,fin,'#cfe8ee',-10,8,8,10,0.7); } });

// the water snake: its body follows the path its head has taken
function snake(){
  const N = 64, R = 10, LEN = 300, group = new T.Group(), trail = [];
  const pos = new Float32Array((N+1)*(R+1)*3), uv = [], index = [];
  for(let i=0;i<=N;i++) for(let j=0;j<=R;j++) uv.push(i/N, j/R);
  for(let i=0;i<N;i++) for(let j=0;j<R;j++){ const a = i*(R+1)+j, b = a+R+1; index.push(a,b,a+1, b,b+1,a+1); }
  const g = new T.BufferGeometry(); g.setIndex(index); g.setAttribute('position',new T.BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const tube = new T.Mesh(g,mat('#fff',{side:T.DoubleSide,map:skin((c,w,h)=>{ fill(c,'#7d8247',w,h);
    for(let x=10;x<w;x+=30){ blob(c,'#33361f',x,20+(x%60),13); blob(c,'#33361f',x+14,170-(x%60),11); }
    c.fillStyle = '#d9cf8a'; c.fillRect(0,108,w,40); })}));
  tube.frustumCulled = false;
  const head = new T.Group(); ball(head,'#6d7340',23,14,11,6,0,0); ball(head,'#d9cf8a',17,9,6,11,0,-6);
  for(const side of [-1,1]) eye(head,14,side*9,7,4.5);
  const tongue = new T.Group(); ball(tongue,'#e4334f',11,1.6,1,9,0,0); ball(tongue,'#e4334f',6,1.2,1,21,3,0).rotation.z = 0.5; ball(tongue,'#e4334f',6,1.2,1,21,-3,0).rotation.z = -0.5;
  tongue.position.x = 28; head.add(tongue); group.add(tube,head);
  let t = 0;
  return {name:'snake', obj:group, len:LEN, wide:30, speed:0.95, world:true, // drawn in pool places, not turned as one piece
    hit(x,y){ let best = 1e9; for(let i=0;i<trail.length;i+=3) best = Math.min(best,Math.hypot(trail[i].x-x,trail[i].y-y)); return best; },
    place(x,y,h,scale,dt,swim,z){
      t += dt*(2+swim*7);
      const gap = LEN*scale/N;
      if(!trail.length) for(let i=0;i<=N;i++) trail.push({x:x-Math.cos(h)*gap*i, y:y-Math.sin(h)*gap*i});
      trail[0].x = x; trail[0].y = y;
      for(let i=1;i<=N;i++){ const a = trail[i-1], b = trail[i] || (trail[i] = {x:a.x,y:a.y}), dx = b.x-a.x, dy = b.y-a.y, d = Math.hypot(dx,dy)||1;
        b.x = a.x+dx/d*gap; b.y = a.y+dy/d*gap; }
      trail.length = N+1;
      const line = trail.map((p,i)=>{ const q = trail[Math.max(0,i-1)], r = trail[Math.min(N,i+1)], d = Math.hypot(r.x-q.x,r.y-q.y)||1;
        const w = Math.sin(t-i*0.24)*Math.min(1,i/14)*20*scale; return {x:p.x-(r.y-q.y)/d*w, y:p.y+(r.x-q.x)/d*w}; });
      for(let i=0;i<=N;i++){ const p = line[i], q = line[Math.max(0,i-1)], r = line[Math.min(N,i+1)], d = Math.hypot(r.x-q.x,r.y-q.y)||1;
        const nx = -(r.y-q.y)/d, ny = (r.x-q.x)/d, radius = (i>N*0.45 ? 12*(1-(i/N-0.45)/0.57) : 10+Math.min(2,i/6))*scale;
        for(let j=0;j<=R;j++){ const a = j/R*PI*2, k = (i*(R+1)+j)*3;
          pos[k] = p.x+nx*Math.sin(a)*radius; pos[k+1] = p.y+ny*Math.sin(a)*radius; pos[k+2] = z+Math.cos(a)*radius; } }
      g.attributes.position.needsUpdate = true; g.computeVertexNormals();
      head.position.set(x,y,z); head.rotation.z = Math.atan2(line[0].y-line[3].y,line[0].x-line[3].x); head.scale.setScalar(scale);
      tongue.visible = Math.sin(t*0.9)>0.55;
    }};
}

function duck(name,len,colors,speed){
  const group = new T.Group(), k = len/130, inner = new T.Group(); group.add(inner); inner.scale.setScalar(k);
  ball(inner,colors.body,52,31,24,-6,0,0); ball(inner,colors.chest,28,28,23,24,0,0);
  const rump = new T.Mesh(new T.ConeGeometry(17,38,16),mat(colors.tail)); rump.rotation.z = PI/2; rump.position.set(-62,0,8); inner.add(rump);
  const wings = [-1,1].map(side=>{ const w = new T.Group(); ball(w,colors.wing,34,13,10,0,0,0); ball(w,colors.patch,14,6,5,-14,side*3,8); w.position.set(-10,side*25,13); inner.add(w); return w; });
  const head = new T.Group(); head.position.set(42,0,26); inner.add(head);
  ball(head,colors.head,22,20,20,0,0,6); ball(head,colors.ring||colors.head,15,15,6,-6,0,-10);
  ball(head,colors.bill,17,10,6,23,0,2); for(const side of [-1,1]) eye(head,9,side*14,18,5.5);
  let t = rnd()*6;
  return {name, obj:group, len, wide:len*0.3, tilt:0.45, speed, floats:true, animate(dt,swim){
    t += dt*(2+swim*6);
    inner.position.z = Math.sin(t)*2.5; inner.rotation.x = Math.sin(t*0.7)*0.05;
    head.position.x = 42+Math.sin(t*2)*swim*5; wings.forEach((w,i)=>w.rotation.x = (i?1:-1)*Math.max(0,Math.sin(t*1.7))*swim*0.25); }};
}
const mother = duck('duck',150,{body:'#8a6b4a',chest:'#7a3f28',tail:'#eee6d8',wing:'#a58a68',patch:'#3668d8',head:'#1f7a44',ring:'#f4f1e8',bill:'#f2b01e'},0.8);
const little = n=>duck('duckling'+n,82,{body:'#ffd93b',chest:'#ffe36a',tail:'#ffd93b',wing:'#f6c723',patch:'#f6c723',head:'#ffe04a',bill:'#f59120'},1);

function turtle(){
  const group = new T.Group();
  const shell = skin((g,w,h)=>{ fill(g,'#5f8c2f',w,h); g.strokeStyle = '#2f4d18'; g.lineWidth = 7; g.fillStyle = '#86ad3f';
    for(let x=0,n=0;x<=w;x+=64,n++) for(let y=(n%2)*32;y<=h;y+=64){ g.beginPath(); for(let i=0;i<=6;i++) g.lineTo(x+Math.cos(i*PI/3)*38,y+Math.sin(i*PI/3)*38); g.stroke(); g.beginPath(); g.arc(x,y,13,0,7); g.fill(); } });
  const dome = new T.Mesh(new T.SphereGeometry(1,32,20,0,PI*2,0,PI/2),mat('#fff',{map:shell,side:T.DoubleSide}));
  dome.rotation.x = PI/2; dome.scale.set(62,30,54); group.add(dome);
  const rim = new T.Mesh(new T.TorusGeometry(1,0.08,10,40),mat('#8a9b3e')); rim.scale.set(61,53,60); group.add(rim);
  ball(group,'#c9c06a',56,48,9,0,0,-3);
  const head = new T.Group(); head.position.set(76,0,4); group.add(head); ball(head,'#79a84a',23,18,15); for(const s of [-1,1]) eye(head,9,s*12,10,5);
  ball(group,'#79a84a',16,6,5,-68,0,0);
  const legs = [[36,1,0.75,44],[36,-1,0.75,44],[-38,1,2.3,30],[-38,-1,2.3,30]].map(([x,side,a,l])=>{ const p = new T.Group(); p.position.set(x,side*40,-2);
    ball(p,'#6f9c40',l*0.62,l*0.27,6,l*0.55,0,0); p.rotation.z = side*a; p.userData = {base:side*a,side}; group.add(p); return p; });
  let t = 0;
  return {name:'turtle', obj:group, len:180, wide:70, tilt:0.2, speed:0.6, animate(dt,swim){
    t += dt*(1.6+swim*5);
    legs.forEach((p,i)=>p.rotation.z = p.userData.base+p.userData.side*Math.sin(t+(i>1?PI:0))*(0.2+swim*0.35));
    head.position.x = 76+Math.sin(t*0.5)*4; }};
}

// the seahorse stays upright, and only looks left or right
function seahorse(){
  const group = new T.Group(), inner = new T.Group(); group.add(inner);
  const spine = new T.CatmullRomCurve3([[16,40,0],[2,48,0],[-10,32,0],[2,12,0],[5,-8,0],[-6,-30,0],[-4,-48,0],[9,-54,0],[14,-44,0],[7,-39,0]].map(p=>new T.Vector3(...p)));
  for(let i=0;i<=46;i++){ const u = i/46, p = spine.getPoint(u), r = smooth(u,[[0,10],[0.1,9],[0.33,15],[0.55,9],[1,3]]);
    ball(inner,i%3?'#f7b81f':'#e08f12',r,r,r*0.8,p.x,p.y,p.z); }
  ball(inner,'#f7b81f',14,7,7,27,39,0).rotation.z = -0.25; eye(inner,13,44,9,4.5);
  for(let i=0;i<4;i++) ball(inner,'#e08f12',4,6,3,-9+i*2,52-i*6,0).rotation.z = 0.7;
  const back = fin([[0,0],[-6,14],[-20,10],[-22,-6],[0,-10]],'#ffd34d',0.85); back.position.set(-4,8,0); inner.add(back);
  let t = 0;
  return {name:'seahorse', obj:group, len:110, wide:34, speed:0.5, upright:true, animate(dt,swim){
    t += dt*(2+swim*4); back.rotation.y = Math.sin(t*4)*0.6; inner.position.y = Math.sin(t)*4; inner.rotation.z = Math.sin(t*0.6)*0.08; }};
}

// a frog seen from above: legs tucked in, stretched out in a hop
function frog(name){
  const group = new T.Group(), green = '#2e8a14', dark = '#1c5e0c';
  ball(group,green,25,20,14,-4,0,0); ball(group,green,17,18,12,16,0,4); ball(group,'#a9cc3a',17,14,6,20,0,-5);
  for(const [x,y] of [[-10,9],[-2,-10],[6,6],[-18,-4]]) ball(group,dark,5,4,2,x,y,13);
  for(const side of [-1,1]){ ball(group,green,8,8,8,22,side*12,13); eye(group,24,side*12,17,6); }
  const limb = (x,side,a,long,wide)=>{ const p = new T.Group(); p.position.set(x,side*15,-3); ball(p,dark,long/2,wide,5,long/2,0,0);
    const foot = new T.Group(); foot.position.x = long; ball(foot,green,13,3.5,3,10,0,0); for(const k of [-1,0,1]) ball(foot,'#8fb81e',3.5,3.5,2.5,21,k*6,0);
    p.add(foot); p.rotation.z = side*a; p.userData = {side,a,foot}; group.add(p); return p; };
  const back = [limb(-14,1,1.9,28,8),limb(-14,-1,1.9,28,8)]; limb(14,1,0.9,13,5); limb(14,-1,0.9,13,5);
  back.forEach(p=>p.userData.foot.rotation.z = -p.userData.side*1.5);
  let t = rnd()*6;
  return {name, kind:'frog', obj:group, len:80, wide:36, tilt:0.2, speed:0.8, animate(dt,swim,s){
    t += dt*3; const out = s && s.hop ? Math.sin(s.hop*PI) : Math.min(1,swim*1.4)*Math.abs(Math.sin(t*3));
    back.forEach(p=>{ const u = p.userData; p.rotation.z = u.side*(u.a+out*0.95); u.foot.rotation.z = -u.side*(1.5-out*1.3); });
    group.children[1].scale.x = 17*(1+Math.sin(t)*0.03); }};
}
// a snail: a coiled shell on a soft body with two eye stalks
function snail(name){
  const group = new T.Group(), skinColour = '#a8702f';
  ball(group,skinColour,30,10,6,6,0,-6); ball(group,skinColour,11,11,9,30,0,-1);
  const shell = new T.Group(); shell.position.set(-8,0,9); group.add(shell);
  for(let i=0;i<44;i++){ const u = i/44, a = u*PI*5.2, r = 17*(1-u), size = 15*(1-u*0.72);
    ball(shell,Math.floor(i/3)%2?'#2a1204':'#8a4a10',size,size,size*0.8,Math.cos(a)*r,Math.sin(a)*r,u*12); }
  const stalks = [-1,1].map(side=>{ const p = new T.Group(); p.position.set(34,side*5,4); ball(p,skinColour,11,2,2,9,0,0); eye(p,19,side,1,4.5); p.rotation.z = side*0.45; group.add(p); return p; });
  let t = rnd()*6;
  const big = new T.Group(); big.add(...group.children); big.scale.setScalar(1.25); group.add(big);
  return {name, kind:'snail', obj:group, len:100, wide:34, tilt:0.25, speed:0.22, animate(dt,swim){
    t += dt*(1.5+swim*4); stalks.forEach((p,i)=>p.rotation.z = (i?1:-1)*(0.45+Math.sin(t+i)*0.18)); big.scale.x = 1.25*(1+Math.sin(t*2)*0.04); }};
}
// a starfish: five soft arms that curl as it creeps, with pale bumps
function starfish(name,color,pale){
  const group = new T.Group();
  const arms = [0,1,2,3,4].map(i=>{ const a = new T.Group(); a.rotation.z = i*PI*2/5; group.add(a);
    const joints = []; let at = a;
    for(let k=0;k<4;k++){ const j = new T.Group(); j.position.x = k?12:6; at.add(j); at = j; joints.push(j);
      const r = 13-k*2.6; ball(j,color,11,r,r*0.6,6,0,0); ball(j,pale,2.6,2.6,2,6,0,r*0.6); }
    return joints; });
  ball(group,color,18,18,11); ball(group,pale,4,4,3,0,0,11);
  let t = rnd()*6;
  return {name, kind:'star', obj:group, len:110, wide:52, tilt:0, speed:0.18, animate(dt,swim){
    t += dt*(1.2+swim*5); arms.forEach((joints,i)=>joints.forEach((j,k)=>{ j.rotation.z = Math.sin(t+i*1.3+k*0.6)*(0.05+swim*0.1); })); }};
}

return [starfish('starfish','#c2410c','#ffb860'), starfish('redstar','#a80f14','#ff9a80'), starfish('goldstar','#c97704','#ffe070'), snail('snail'), snail('snail2'),
  arowana,
  koi('koi',150,[[ORANGE,130,20,62],[ORANGE,350,235,50],[BLACK,245,40,34],[BLACK,330,160,24],[ORANGE,440,0,44]],1),
  koi('redkoi',158,[[RED,120,0,58],[RED,300,235,66],[RED,445,0,38],[RED,215,130,26]],1.05),
  koi('spotkoi',158,[[RED,140,230,52],[RED,370,10,70],[BLACK,230,20,30],[BLACK,110,70,22],[BLACK,310,215,24]],0.95),
  gold, flower, angel('angelfish',0.9), angel('angelfish2',1), tetra('tetra',1.5), tetra('tetra2',1.65),
  snake(), mother, little(1), little(2), turtle(), seahorse(), frog('frog'), frog('frog2')];
}
