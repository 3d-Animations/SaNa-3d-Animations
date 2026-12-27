// Finer 3D friends: smooth shaped bodies, painted skin, curved see-through fins, glassy eyes,
// wet shine, moving water light and real shadows. Each replaces the simple friend of the same name.
// Still our own models: +x is the nose, z is up (towards the child).
(()=>{
const T = THREE, PI = Math.PI;
const water = {value:0}; // the clock for the light that ripples over everyone
let seed = 5; const rnd = ()=>(seed = (seed*16807)%2147483647)/2147483647;

// a smooth curve through [u,value] knots (no flat spots, no lumps)
const curve = k=>u=>{
  let i = 0; while(i<k.length-2 && u>k[i+1][0]) i++;
  const [x1,y1] = k[i], [x2,y2] = k[i+1], a = k[i-1]||k[i], b = k[i+2]||k[i+1], h = x2-x1, t = Math.max(0,Math.min(1,(u-x1)/h));
  const m1 = (y2-a[1])/(x2-a[0])*h, m2 = (b[1]-y1)/(b[0]-x1)*h, t2 = t*t, t3 = t2*t;
  return (2*t3-3*t2+1)*y1+(t3-2*t2+t)*m1+(-2*t3+3*t2)*y2+(t3-t2)*m2;
};
function canvas(w,h){ const c = document.createElement('canvas'); c.width = w; c.height = h; return [c,c.getContext('2d')]; }
function tex(c,colour){ const t = new T.CanvasTexture(c); if(colour) t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }

// a little sky to shine in the wet skin
let sky;
function env(){
  if(sky) return sky;
  const [c,g] = canvas(256,128), l = g.createLinearGradient(0,0,0,128);
  [[0,'#ffffff'],[0.35,'#bfe6f2'],[0.55,'#5a9aa0'],[1,'#3a5a48']].forEach(s=>l.addColorStop(...s)); g.fillStyle = l; g.fillRect(0,0,256,128);
  g.fillStyle = '#fff'; for(const [x,y,r] of [[60,30,16],[170,22,10]]){ g.beginPath(); g.arc(x,y,r,0,7); g.fill(); }
  sky = tex(c,true); sky.mapping = T.EquirectangularReflectionMapping; return sky;
}
function mat(o){
  const m = new T.MeshPhysicalMaterial(Object.assign({roughness:0.38,metalness:0.08,clearcoat:0.7,clearcoatRoughness:0.18,envMap:env(),envMapIntensity:0.35},o));
  m.onBeforeCompile = s=>{ // bright water lines sliding over the skin
    s.uniforms.uWater = water;
    s.vertexShader = 'varying vec3 vPool;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvPool = (modelMatrix*vec4(transformed,1.0)).xyz;');
    s.fragmentShader = 'uniform float uWater; varying vec3 vPool;\n'+s.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>
      vec2 p = vPool.xy*0.045;
      p += vec2(sin(p.y*1.3+uWater),cos(p.x*1.1-uWater*0.8));
      float line = pow(1.0-abs(sin(p.x)+sin(p.y))*0.5,6.0);
      gl_FragColor.rgb += vec3(0.11,0.13,0.12)*line;`);
  };
  return m;
}
const shadowed = m=>{ m.castShadow = true; return m; };

// ---- painting ----
// skin canvas: across = tail to nose. The top half is one side (back to belly); the other side mirrors it.
const SW = 1024, SH = 256;
function skins(paint){
  const [c,g] = canvas(SW,SH*2), [bc,bg] = canvas(SW,SH*2);
  const [h,hg] = canvas(SW,SH), [b,hb] = canvas(SW,SH);
  hb.fillStyle = '#808080'; hb.fillRect(0,0,SW,SH);
  paint(hg,hb);
  for(const [to,from] of [[g,h],[bg,b]]){ to.drawImage(from,0,0); to.save(); to.translate(0,SH*2); to.scale(1,-1); to.drawImage(from,0,0); to.restore(); }
  return {map:tex(c,true), bumpMap:tex(bc), bumpScale:1.6};
}
const bands = (g,stops,w=SW,h=SH)=>{ const l = g.createLinearGradient(0,0,0,h); stops.forEach(s=>l.addColorStop(...s)); g.fillStyle = l; g.fillRect(0,0,w,h); };
function oval(g,fill,x,y,rx,ry){ g.fillStyle = fill; g.beginPath(); g.ellipse(x,y,rx,ry,0,0,PI*2); g.fill(); }
function glow(g,x,y,rx,ry,colour){ g.save(); g.translate(x,y); g.scale(rx,ry); const r = g.createRadialGradient(0,0,0,0,0,1);
  r.addColorStop(0,colour); r.addColorStop(1,colour.slice(0,7)+'00'); g.fillStyle = r; g.fillRect(-1,-1,2,2); g.restore(); }
// overlapping scales, each with its own rounded shading, edge and glint
function scales(g,b,{rx,ry,from,to,edge='#00000070',shine='#ffffff66',top=0,bottom=SH}){
  for(let x=from,n=0;x<to;x+=rx*1.15,n++) for(let y=top+(n%2)*ry;y<bottom+ry;y+=ry*2){
    const fade = Math.min(1,(to-x)/(rx*4),(x-from)/(rx*3)+0.3);
    const arc = (c,style,width,a=-PI*0.55,z=PI*0.55,dx=0)=>{ c.strokeStyle = style; c.lineWidth = width; c.beginPath(); c.ellipse(x+dx,y,rx,ry,0,a,z); c.stroke(); };
    g.globalAlpha = fade;
    const r = g.createRadialGradient(x+rx*0.2,y-ry*0.3,0,x,y,rx*1.1); r.addColorStop(0,shine); r.addColorStop(0.55,'#ffffff00'); r.addColorStop(1,'#00000030');
    g.fillStyle = r; g.beginPath(); g.ellipse(x,y,rx,ry,0,-PI/2,PI/2); g.fill();
    arc(g,edge,Math.max(2,rx*0.13)); arc(g,shine,Math.max(1,rx*0.08),-PI*0.4,PI*0.25,-rx*0.14);
    g.globalAlpha = 1;
    const br = b.createRadialGradient(x,y,0,x,y,rx*1.1); br.addColorStop(0,'#c8c8c8'); br.addColorStop(1,'#505050');
    b.globalAlpha = fade; b.fillStyle = br; b.beginPath(); b.ellipse(x,y,rx,ry,0,-PI/2,PI/2); b.fill(); b.globalAlpha = 1;
  }
}
function gill(g,b,x,dark){ for(const [c,w,dx] of [[g,9,0],[b,12,0]]){ c.strokeStyle = c===g?dark:'#303030'; c.lineWidth = w; c.beginPath(); c.moveTo(x+30,18); c.quadraticCurveTo(x-55,SH*0.55,x+38,SH-22); c.stroke(); }
  g.strokeStyle = '#ffffff55'; g.lineWidth = 4; g.beginPath(); g.moveTo(x+40,24); g.quadraticCurveTo(x-42,SH*0.55,x+48,SH-28); g.stroke(); }

// ---- shapes ----
// a lofted body: at each place u (0 tail, 1 nose) a half width, height above and depth below the middle line
function loft(len,{wide,top,bot,mid=()=>0},material){
  const NU = 72, NV = 40, pos = [], uv = [], index = [];
  for(let i=0;i<=NU;i++){ const u = i/NU;
    for(let j=0;j<=NV;j++){ const a = j/NV*PI*2, c = Math.cos(a);
      pos.push((u-0.5)*len, Math.sin(a)*Math.max(0.2,wide(u)), mid(u)+c*Math.max(0.2,c>=0?top(u):bot(u))); uv.push(u,1-j/NV); } }
  for(let i=0;i<NU;i++) for(let j=0;j<NV;j++){ const a = i*(NV+1)+j, b = a+NV+1; index.push(a,a+1,b, b,a+1,b+1); }
  const g = new T.BufferGeometry(); g.setIndex(index);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return shadowed(new T.Mesh(g,material));
}
// a fin's skin: fine rays fanning from its root (bottom of the canvas) to its edge
function rays(inner,outer,ray,{spiky=0,dots}={}){
  const [c,g] = canvas(256,256), l = g.createLinearGradient(0,256,0,0); l.addColorStop(0,inner); l.addColorStop(1,outer);
  g.fillStyle = l; g.beginPath(); g.moveTo(0,256); g.lineTo(0,14);
  for(let i=0;i<16;i++) g.quadraticCurveTo(i*16+8,spiky?34+spiky:-6,(i+1)*16,12);
  g.lineTo(256,256); g.fill();
  g.globalCompositeOperation = 'source-atop';
  for(let i=0;i<=22;i++){ const x = i/22*256; g.strokeStyle = ray; g.lineWidth = 3; g.beginPath(); g.moveTo(x,256); g.quadraticCurveTo(x-6,128,x,0); g.stroke();
    g.strokeStyle = '#ffffff55'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x+4,256); g.quadraticCurveTo(x-2,128,x+5,0); g.stroke(); }
  if(dots) for(let i=0;i<70;i++) oval(g,dots,rnd()*256,40+rnd()*200,3,5);
  return tex(c,true);
}
// a curved fin between its root and its edge (lists of [x,z] or [x,y,z]); it ripples as it swims
function fin(root,edge,map,opacity=0.93){
  const path = list=>new T.CatmullRomCurve3(list.map(p=>p.length===2?new T.Vector3(p[0],0,p[1]):new T.Vector3(...p)));
  const a = path(root), b = path(edge), N = 24, M = 8, pos = [], uv = [], index = [];
  for(let i=0;i<=N;i++){ const s = i/N, p = a.getPoint(s), q = b.getPoint(s);
    for(let j=0;j<=M;j++){ const r = j/M; pos.push(p.x+(q.x-p.x)*r, p.y+(q.y-p.y)*r, p.z+(q.z-p.z)*r); uv.push(s,r); } }
  for(let i=0;i<N;i++) for(let j=0;j<M;j++){ const k = i*(M+1)+j, l = k+M+1; index.push(k,l,k+1, k+1,l,l+1); }
  const g = new T.BufferGeometry(); g.setIndex(index);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  const m = shadowed(new T.Mesh(g,mat({map,side:T.DoubleSide,transparent:true,opacity,alphaTest:0.15,roughness:0.45,clearcoat:0.4})));
  m.userData = {base:g.attributes.position.array.slice()};
  return m;
}
// a glassy eye looking out of one side: rim, coloured ring, dark middle and two glints
function eye(parent,x,y,z,r,side,iris,rim){
  const e = new T.Group(); e.position.set(x,y,z); e.rotation.z = -side*0.18; parent.add(e);
  const disc = (colour,rad,depth,dx=0,dz=0,o)=>{ const m = new T.Mesh(new T.SphereGeometry(1,28,18),mat(Object.assign({color:colour},o)));
    m.scale.set(rad,rad*0.45,rad); m.position.set(dx,side*depth,dz); e.add(m); return m; };
  const ring = new T.Mesh(new T.TorusGeometry(r*1.0,r*0.09,10,32),mat({color:rim,roughness:0.5,clearcoat:0.2})); ring.rotation.x = PI/2; ring.position.y = side*r*0.12; e.add(ring);
  disc(iris,r,0,0,0,{roughness:0.15,clearcoat:1});
  disc('#0b0b0d',r*0.6,r*0.22,0,0,{roughness:0.05,clearcoat:1});
  const glint = (dx,dz,s)=>{ const m = new T.Mesh(new T.SphereGeometry(s,10,8),new T.MeshBasicMaterial({color:'#fff'})); m.position.set(dx,side*r*0.52,dz); e.add(m); };
  glint(r*0.2,r*0.24,r*0.14); glint(-r*0.2,-r*0.18,r*0.07);
  e.userData.side = side; return e;
}
const look = new T.Vector3();
const facing = eyes=>eyes.forEach(e=>{ e.parent.updateWorldMatrix(true,false); e.visible = look.set(0,e.userData.side,0).transformDirection(e.parent.matrixWorld).z>-0.2; });
function tube(points,r,colour){ const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),16,r,8),mat({color:colour})); return shadowed(m); }

// ---- the swimming fish: body and everything on it wave together; it leans into turns ----
function swimmer(o,build){
  const group = new T.Group(), inner = new T.Group(); group.add(inner);
  const {body,parts,fins,flaps} = build(inner);
  const eyes = []; inner.traverse(m=>{ if(m.userData.side) eyes.push(m); });
  const base = body.geometry.attributes.position.array.slice(), L = o.len;
  const wave = (x,phase,amp)=>{ const back = 0.5-x/L; return Math.sin(phase-back*4.2)*amp*back*back*L; };
  let phase = rnd()*6, last = null, bank = 0;
  return Object.assign(o,{obj:group, real:true, animate(dt,swim,s){
    phase += dt*(3+swim*9); water.value += dt/all;
    const amp = 0.06+swim*0.07;
    if(s && dt>0){ if(last!==null){ const turn = Math.atan2(Math.sin(s.h-last),Math.cos(s.h-last))/dt; bank += (Math.max(-0.5,Math.min(0.5,turn*0.18))-bank)*Math.min(1,dt*5); } last = s.h; }
    inner.rotation.x = bank+Math.sin(phase*0.5)*0.05;
    const p = body.geometry.attributes.position, a = p.array;
    for(let i=0;i<a.length;i+=3) a[i+1] = base[i+1]+wave(base[i],phase,amp);
    p.needsUpdate = true;
    for(const m of fins){ const q = m.geometry.attributes.position, v = q.array, b = m.userData.base, uv = m.geometry.attributes.uv.array;
      for(let i=0,k=0;i<v.length;i+=3,k+=2){ const r = uv[k+1];
        v[i+1] = b[i+1]+wave(Math.max(-L*0.75,b[i]),phase,amp)+Math.sin(phase*1.6-uv[k]*5-r*2)*r*r*L*0.018; }
      q.needsUpdate = true; m.geometry.computeVertexNormals(); }
    for(const [m,x,y] of parts) m.position.y = y+wave(x,phase,amp);
    for(const [m,side] of flaps) m.rotation.z = side*(0.28+Math.sin(phase*0.9)*0.22);
    facing(eyes);
  }});
}
let all = 1; // how many friends share the water clock

function arowana(){
  const L = 300, X = u=>(u-0.5)*L;
  const wide = curve([[0,3],[0.15,10],[0.4,19],[0.65,23],[0.82,22],[0.93,16],[1,4]]);
  const top = curve([[0,10],[0.15,17],[0.4,27],[0.65,31],[0.82,28],[0.93,20],[1,9]]);
  const bot = curve([[0,10],[0.15,21],[0.4,39],[0.65,45],[0.82,38],[0.93,21],[1,2]]);
  const skin = skins((g,b)=>{
    bands(g,[[0,'#3c3c1c'],[0.14,'#6e5e22'],[0.36,'#b8963c'],[0.6,'#dcc274'],[0.82,'#cdbb86'],[1,'#aaa282']]);
    scales(g,b,{rx:36,ry:28,from:40,to:760,edge:'#5c430e99',shine:'#fff3b0aa',top:6});
    glow(g,520,130,330,46,'#fff6c055'); glow(g,500,0,600,50,'#1f2a1088');
    // the bony head, smooth, with its plates
    const h = g.createLinearGradient(0,0,0,SH); h.addColorStop(0,'#5a5a30'); h.addColorStop(0.35,'#c2a64c'); h.addColorStop(0.62,'#f0dc9a'); h.addColorStop(1,'#d8d2b4');
    g.fillStyle = h; g.beginPath(); g.moveTo(SW,0); g.lineTo(770,0); g.quadraticCurveTo(720,130,775,SH); g.lineTo(SW,SH); g.fill();
    gill(g,b,772,'#6b4c12'); glow(g,830,150,60,70,'#ffe68a99');
    g.strokeStyle = '#6b4c12aa'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(800,190); g.quadraticCurveTo(880,215,960,160); g.stroke();
    g.beginPath(); g.moveTo(SW,108); g.quadraticCurveTo(960,128,905,170); g.stroke(); // the long upturned mouth
  });
  const flesh = rays('#c3a94e','#e8d9a0','#7a5c14aa'), dark = rays('#8d7a30','#c9a44a','#5c430ecc'), rosy = rays('#b9984a','#d88a5a','#7a3a14aa');
  return swimmer({name:'arowana',len:L,wide:55,tilt:1.0,speed:0.9},inner=>{
    const body = loft(L,{wide,top,bot},mat(Object.assign({color:'#ffffff',metalness:0.2,roughness:0.34,envMapIntensity:0.25},skin))); inner.add(body);
    const fins = [
      fin([[X(0.03),8],[X(0),0],[X(0.03),-8]],[[X(0)-30,34],[X(0)-58,0],[X(0)-30,-34]],rosy),
      fin([[X(0.04),top(0.04)-2],[X(0.2),top(0.2)-2],[X(0.36),top(0.36)-3]],[[X(0.0)-18,top(0)+18],[X(0.13),top(0.13)+25],[X(0.34),top(0.34)+3]],dark),
      fin([[X(0.04),-bot(0.04)+2],[X(0.28),-bot(0.28)+2],[X(0.54),-bot(0.54)+3]],[[X(0)-18,-bot(0)-18],[X(0.18),-bot(0.18)-27],[X(0.52),-bot(0.52)-4]],dark)];
    const parts = [], flaps = [];
    for(const side of [-1,1]){
      const pec = new T.Group(); pec.position.set(X(0.72),side*wide(0.72)*0.85,-bot(0.72)*0.62);
      const f = fin([[6,0,3],[0,0,-2],[-8,0,-8]],[[-26,side*14,-18],[-74,side*24,-30],[-60,side*14,-6]],flesh); pec.add(f); inner.add(pec); parts.push([pec,X(0.72),pec.position.y]); flaps.push([pec,side]);
      const z = 7, u = 0.905, y = wide(u)*Math.sqrt(1-Math.pow(z/top(u),2));
      parts.push([eye(inner,X(u),side*y*0.94,z,10.5,side,'#e2b038','#8a6a20'),X(u),side*y*0.94]);
      const bar = tube([[X(0.99),side*3,7],[X(1)+16,side*9,6],[X(1)+25,side*16,-2]],1.6,'#a88a34'); inner.add(bar); parts.push([bar,X(1),0]);
    }
    inner.add(...fins);
    return {body,parts,fins,flaps};
  });
}

function flowerhorn(){
  const L = 215, X = u=>(u-0.5)*L;
  const wide = curve([[0,4],[0.1,8],[0.3,20],[0.5,28],[0.66,29],[0.8,29],[0.9,23],[0.96,12],[1,2]]);
  const top = curve([[0,14],[0.1,17],[0.3,41],[0.5,55],[0.65,55],[0.72,54],[0.8,52],[0.86,44],[0.91,33],[0.95,23],[0.98,15],[1,6]]);
  const bot = curve([[0,14],[0.1,16],[0.3,39],[0.5,50],[0.65,49],[0.78,42],[0.9,26],[0.96,17],[1,8]]);
  const skin = skins((g,b)=>{
    bands(g,[[0,'#8e1f3c'],[0.18,'#d83a54'],[0.45,'#ee5d64'],[0.7,'#f48a86'],[1,'#f7b3a2']]);
    scales(g,b,{rx:24,ry:15,from:30,to:720,edge:'#8a123488',shine:'#ffd9d0aa'});
    for(let i=0;i<190;i++){ const x = 60+rnd()*640, y = 40+rnd()*190; oval(g,i%3?'#cfe9ffdd':'#7cc4ffdd',x,y,7,4.5); }
    for(let x=120,n=0;x<700;x+=50,n++){ const y = 118+Math.sin(n*1.9)*8; glow(g,x,y,34,28,'#140a1cff'); oval(g,'#160c1e',x,y,19,15); oval(g,'#e8f4ffcc',x+22,y+2,5,8); }
    glow(g,330,150,300,60,'#ff9a5a55');
    // the face and the great forehead
    const f = g.createLinearGradient(0,0,0,SH); f.addColorStop(0,'#d42a44'); f.addColorStop(0.5,'#f0645c'); f.addColorStop(1,'#f8b09a');
    for(let k=0;k<12;k++){ const x = 680+k*12; g.fillStyle = f; g.globalAlpha = k<11?0.22:1; g.beginPath(); g.moveTo(SW,0); g.lineTo(x+20,0); g.quadraticCurveTo(x-45,140,x+30,SH); g.lineTo(SW,SH); g.fill(); } g.globalAlpha = 1;
    g.strokeStyle = '#ffd0c8aa'; g.lineWidth = 3.5;
    for(let x=700,n=0;x<990;x+=30,n++) for(let y=(n%2)*13;y<84;y+=26){ g.globalAlpha = Math.max(0,1-y/95);
      g.beginPath(); for(let i=0;i<=6;i++) g.lineTo(x+Math.cos(i*PI/3)*21,y+Math.sin(i*PI/3)*15); g.stroke();
      b.fillStyle = '#b8b8b8'; b.beginPath(); b.ellipse(x,y,15,10,0,0,7); b.fill(); } g.globalAlpha = 1;
    glow(g,860,0,190,110,'#ff3050aa'); glow(g,850,26,80,30,'#ffd0d8bb');
    g.globalAlpha = 0.55; gill(g,b,768,'#8a1430'); g.globalAlpha = 1;
    g.strokeStyle = '#8a1430'; g.lineWidth = 6; g.beginPath(); g.moveTo(SW,168); g.quadraticCurveTo(985,172,955,196); g.stroke();
  });
  let humpAt;
  const back = rays('#c2405e','#7d5aa8','#4a2a70cc',{dots:'#aee0ffcc'}), tailskin = rays('#e8567a','#b04a86','#7a1c48bb',{dots:'#cfe9ffcc'}), pale = rays('#f58a86','#f7b6a8','#b8405899');
  return swimmer({name:'flowerhorn',len:L,wide:68,tilt:1.22,speed:0.85},inner=>{
    const body = loft(L,{wide,top,bot},mat(Object.assign({color:'#ffffff'},skin))); inner.add(body);
    { const [hc,hg] = canvas(512,256), l = hg.createLinearGradient(0,0,0,256); l.addColorStop(0,'#ff6470'); l.addColorStop(0.55,'#e63250'); l.addColorStop(1,'#d8404e'); hg.fillStyle = l; hg.fillRect(0,0,512,256);
      hg.strokeStyle = '#ffd0c899'; hg.lineWidth = 2.5;
      for(let x=0,n=0;x<=520;x+=24,n++) for(let y=(n%2)*14;y<200;y+=28){ hg.globalAlpha = Math.max(0.15,1-y/220); hg.beginPath(); for(let i=0;i<=6;i++) hg.lineTo(x+Math.cos(i*PI/3)*16,y+Math.sin(i*PI/3)*16); hg.stroke(); }
      const map = tex(hc,true), hump = shadowed(new T.Mesh(new T.SphereGeometry(1,48,32),mat({map,bumpMap:map,bumpScale:0.8,roughness:0.3})));
      hump.rotation.x = PI/2; hump.scale.set(33,31,25); hump.position.set(X(0.82),0,42); inner.add(hump); humpAt = [hump,X(0.82),0]; }
    const fins = [
      fin([[X(0.035),11],[X(0),0],[X(0.035),-11]],[[X(0)-34,44],[X(0)-55,4],[X(0)-34,-44]],tailskin),
      fin([[X(0.12),top(0.12)-3],[X(0.36),top(0.36)-4],[X(0.65),top(0.65)-4]],[[X(0)-30,top(0.1)+28],[X(0.24),top(0.3)+34],[X(0.66),top(0.66)+11]],back),
      fin([[X(0.12),-bot(0.12)+3],[X(0.3),-bot(0.3)+4],[X(0.52),-bot(0.52)+4]],[[X(0)-22,-bot(0.1)-32],[X(0.18),-bot(0.3)-32],[X(0.5),-bot(0.5)-9]],back),
      fin([[X(0.68),-bot(0.68)+4],[X(0.64),-bot(0.64)+3],[X(0.6),-bot(0.6)+3]],[[X(0.6),-bot(0.6)-22],[X(0.48),-bot(0.5)-30],[X(0.42),-bot(0.5)-22]],back)];
    const parts = [], flaps = [];
    for(const side of [-1,1]){
      const pec = new T.Group(); pec.position.set(X(0.68),side*wide(0.68)*0.97,-14);
      pec.add(fin([[3,0,8],[0,0,0],[3,0,-8]],[[-30,side*8,20],[-44,side*12,-2],[-28,side*8,-22]],pale,0.8)); inner.add(pec); parts.push([pec,X(0.68),pec.position.y]); flaps.push([pec,side]);
      const u = 0.87, z = 14, y = wide(u)*Math.sqrt(1-Math.pow(z/top(u),2));
      parts.push([eye(inner,X(u),side*y*0.95,z,9.5,side,'#c8281e','#f0776a'),X(u),side*y*0.95]);
    }
    const lips = [[2.8,-1,'#e8636c'],[2.4,-8,'#d65562']].map(([r,z,c])=>{ const m = tube([[X(0.96),-7,z-2],[X(1)+1,0,z],[X(0.96),7,z-2]],r,c); inner.add(m); parts.push([m,X(1),0]); return m; });
    parts.push(humpAt); inner.add(...fins);
    return {body,parts,fins,flaps};
  });
}

// ---- the duck: shaped body, neck and head, folded wings, a flat bill ----
function duck(){
  const L = 150, group = new T.Group(), inner = new T.Group(); group.add(inner);
  const feather = (g,x,y,rx,ry,fill,edge)=>{ g.fillStyle = fill; g.beginPath(); g.moveTo(x+rx,y); g.bezierCurveTo(x+rx*0.4,y-ry*1.2,x-rx,y-ry,x-rx,y); g.bezierCurveTo(x-rx,y+ry,x+rx*0.4,y+ry*1.2,x+rx,y); g.fill();
    g.strokeStyle = edge; g.lineWidth = 2.5; g.stroke(); };
  const coat = skins((g,b)=>{
    bands(g,[[0,'#5a4030'],[0.3,'#8c6a4c'],[0.6,'#b39a7c'],[1,'#e6dcc8']]);
    for(let x=80,n=0;x<760;x+=30,n++) for(let y=(n%2)*13;y<SH;y+=26){ const flank = y>110;
      feather(g,x,y,25,13,flank?'#c9b496':'#6e503a',flank?'#7a5c42cc':'#c8ab86cc');
      oval(g,'#3a2a1ecc',x-4,y,9,4); feather(b,x,y,25,13,'#a0a0a0','#404040'); }
    const chest = g.createLinearGradient(690,0,800,0); chest.addColorStop(0,'#6e2e1e00'); chest.addColorStop(1,'#6e2e1e'); g.fillStyle = chest; g.fillRect(690,0,SW-690,SH);
    for(let i=0;i<500;i++) oval(g,i%2?'#a85a3a99':'#3a160e99',760+rnd()*264,rnd()*SH,5,2.5);
    g.fillStyle = '#1c1a1c'; g.fillRect(0,0,150,120); g.fillStyle = '#f4efe2'; g.fillRect(0,120,130,136); glow(g,0,100,190,130,'#f4efe2dd');
  });
  const body = loft(L*0.82,{
    wide:curve([[0,1],[0.12,13],[0.35,31],[0.6,36],[0.82,31],[0.95,19],[1,3]]),
    top:curve([[0,2],[0.12,9],[0.35,24],[0.6,29],[0.82,27],[0.95,17],[1,3]]),
    bot:curve([[0,2],[0.12,9],[0.35,22],[0.6,28],[0.82,27],[0.95,18],[1,3]]),
    mid:curve([[0,26],[0.15,13],[0.35,3],[0.6,0],[0.85,1],[1,4]])},mat(Object.assign({color:'#ffffff',roughness:0.65,clearcoat:0.25,envMapIntensity:0.2},coat)));
  body.position.x = -12; inner.add(body);
  // neck and head in one smooth piece, leaning up and forward
  const [nc,ng] = canvas(512,64), n = ng.createLinearGradient(0,0,512,0);
  [[0,'#6e2e1e'],[0.2,'#6e2e1e'],[0.24,'#f6f2e8'],[0.28,'#f6f2e8'],[0.31,'#0f4a2c'],[0.6,'#1d8a4e'],[0.85,'#12603c'],[1,'#0d4530']].forEach(s=>n.addColorStop(...s)); ng.fillStyle = n; ng.fillRect(0,0,512,64);
  const spine = new T.CatmullRomCurve3([[18,0,2],[37,0,20],[44,0,36],[50,0,49],[60,0,52],[70,0,49]].map(p=>new T.Vector3(...p)));
  const thick = curve([[0,23],[0.18,14.5],[0.35,11.5],[0.55,13],[0.72,17.5],[0.88,14],[1,7]]);
  { const NU = 48, NV = 32, pos = [], uv = [], index = [], side = new T.Vector3(0,1,0);
    for(let i=0;i<=NU;i++){ const u = i/NU, p = spine.getPoint(u), d = spine.getTangent(u), up = new T.Vector3().crossVectors(d,side).normalize(), r = thick(u);
      for(let j=0;j<=NV;j++){ const a = j/NV*PI*2; pos.push(p.x+up.x*Math.cos(a)*r, Math.sin(a)*r*0.9, p.z+up.z*Math.cos(a)*r); uv.push(u,j/NV); } }
    for(let i=0;i<NU;i++) for(let j=0;j<NV;j++){ const a = i*(NV+1)+j, b = a+NV+1; index.push(a,b,a+1, b,b+1,a+1); }
    const g = new T.BufferGeometry(); g.setIndex(index); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.computeVertexNormals();
    // make sure the faces point outwards
    const nn = g.attributes.normal, at = 24*(NV+1); if(nn.getZ(at)<0){ const ix = g.index.array; for(let i=0;i<ix.length;i+=3){ const t = ix[i+1]; ix[i+1] = ix[i+2]; ix[i+2] = t; } g.computeVertexNormals(); }
    inner.add(shadowed(new T.Mesh(g,mat({map:tex(nc,true),side:T.DoubleSide,roughness:0.32,metalness:0.25})))); }
  const bill = loft(30,{wide:curve([[0,9],[0.5,8],[0.85,7],[1,1.5]]),top:curve([[0,7],[0.5,3.5],[0.85,2.5],[1,1]]),bot:curve([[0,5],[0.5,3],[0.85,2],[1,1]])},mat({color:'#f4b41c',roughness:0.3}));
  bill.position.set(80,0,46); bill.rotation.y = 0.14; inner.add(bill);
  const lip = tube([[68,-8,45],[80,-8.2,43.6],[93,0,43.6],[80,8.2,43.6],[68,8,45]],0.8,'#a86a08'); inner.add(lip);
  const eyes = [-1,1].map(s=>eye(inner,60,s*14.6,54,4.2,s,'#3a2410','#14402a'));
  // wings: long layered feathers with the blue patch
  const [wc,wg] = canvas(512,256);
  { wg.fillStyle = '#7a5a40'; wg.fillRect(0,0,512,256); wg.beginPath(); wg.ellipse(270,128,240,104,0,0,7); wg.clip(); bands(wg,[[0,'#6a4c36'],[1,'#9a7c5e']],512,256);
    for(let x=470,k=0;x>190;x-=34,k++) for(let y=30+(k%2)*16;y<240;y+=32) feather(wg,x,y,30,16,'#7a5a40','#d8c0a0');
    for(let y=40;y<230;y+=26) feather(wg,130,y,125,15,y>150?'#e8ddc8':'#4a3628','#cbb392');
    wg.fillStyle = '#f6f2e8'; wg.fillRect(150,168,130,48); wg.fillStyle = '#2257d8'; wg.fillRect(155,176,120,32); glow(wg,215,188,50,16,'#8fc0ffdd'); }
  const wingMap = tex(wc,true);
  const wings = [-1,1].map(s=>{ const w = new T.Group(); w.position.set(-20,s*27,9);
    // a shallow shell that hugs the body; its picture is laid on from the side
    const g = new T.SphereGeometry(1,48,32), p = g.attributes.position, uv = g.attributes.uv;
    for(let i=0;i<p.count;i++){ const x = p.getX(i), z = p.getZ(i); uv.setXY(i,(x+1)/2,(z+1)/2); p.setZ(i,z*(x<0?1+x*0.55:1)+(x<0?x*x*0.45:0)); }
    g.computeVertexNormals();
    const m = shadowed(new T.Mesh(g,mat({map:wingMap,roughness:0.6,clearcoat:0.25,envMapIntensity:0.2}))); m.scale.set(43,7,17); w.add(m); w.rotation.z = -s*0.07; inner.add(w); return w; });
  // the little rings it makes on the water
  const wake = [0,1].map(()=>{ const m = new T.Mesh(new T.RingGeometry(0.93,1,64),new T.MeshBasicMaterial({color:'#eafeff',transparent:true,depthWrite:false})); m.position.z = -14; group.add(m); return m; });
  let t = rnd()*6;
  return {name:'duck', obj:group, len:L, wide:L*0.3, tilt:1.12, speed:0.8, floats:true, real:true, animate(dt,swim){
    t += dt*(2+swim*6); water.value += dt/all;
    inner.position.z = Math.sin(t)*2.5; inner.rotation.x = Math.sin(t*0.7)*0.05; inner.rotation.y = Math.sin(t*1.3)*swim*0.04;
    facing(eyes);
    wings.forEach((w,i)=>w.rotation.x = (i?1:-1)*Math.max(0,Math.sin(t*1.7))*swim*0.3);
    wake.forEach((m,i)=>{ const k = (t*0.12+i*0.5)%1; m.scale.set(62+k*40,24+k*30,1); m.material.opacity = 0.45*(1-k); }); }};
}

const REAL = {arowana,flowerhorn,duck}, simple = makeSwimmers;
makeSwimmers = ()=>{ all = Object.keys(REAL).length; return simple().map(s=>REAL[s.name] ? REAL[s.name]() : s); };
})();
