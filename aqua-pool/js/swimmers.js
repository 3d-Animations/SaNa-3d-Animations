// Every swimmer is our own 3D model, drawn here: smooth shaped bodies, painted skin, curved see-through fins,
// glassy eyes, wet shine, moving water light and real shadows. Each faces +x; z is up, towards the child.
// makeSwimmers() gives [{name, obj, len, wide, tilt, speed, animate(dt,swim,s), ...}]
var makeSwimmers;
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
  const {caustics=1,underwater=false,...finish} = o;
  const m = new T.MeshPhysicalMaterial(Object.assign({roughness:0.45,metalness:0.06,clearcoat:0.45,clearcoatRoughness:0.22,envMap:env(),envMapIntensity:0.2},finish));
  m.onBeforeCompile = s=>{ // bright water lines sliding over the skin
    s.uniforms.uWater = water;
    s.vertexShader = 'varying vec3 vPool;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvPool = (modelMatrix*vec4(transformed,1.0)).xyz;');
    s.fragmentShader = 'uniform float uWater; varying vec3 vPool;\n'+s.fragmentShader;
    if(underwater){
      // Project diffuse light through the water before the filmic highlight roll-off.
      s.fragmentShader=s.fragmentShader.replace('#include <tonemapping_fragment>',`
        vec2 waterPoint=(vPool.xy+vec2(.33,-.18)*vPool.z)*.035;
        float tide=uWater*.65;
        waterPoint+=.68*vec2(sin(waterPoint.y+tide),cos(waterPoint.x-tide*.72));
        float shimmer=pow(max(0.0,1.0-.5*abs(sin(waterPoint.x)+sin(waterPoint.y))),5.5);
        float nearSurface=smoothstep(-270.0,235.0,vPool.y);
        float farSide=1.0-smoothstep(-320.0,75.0,vPool.z);
        vec3 underwaterColor=gl_FragColor.rgb*mix(vec3(.82,.94,1.01),vec3(1.0),nearSurface);
        underwaterColor=mix(underwaterColor,vec3(.014,.064,.082),farSide*.095);
        gl_FragColor.rgb=underwaterColor*(1.0+shimmer*(.06+.23*nearSurface)*${caustics.toFixed(2)})
          +vec3(.020,.036,.034)*shimmer*${caustics.toFixed(2)};
        #include <tonemapping_fragment>`);
    }else{
      s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>
        vec2 p = vPool.xy*0.045;
        p += vec2(sin(p.y*1.3+uWater),cos(p.x*1.1-uWater*0.8));
        float line = pow(1.0-abs(sin(p.x)+sin(p.y))*0.5,6.0);
        gl_FragColor.rgb += vec3(0.07,0.09,0.08)*line*${caustics.toFixed(2)};`);
    }
  };
  m.customProgramCacheKey = ()=>`${caustics}:${underwater}`;
  return m;
}
const shadowed = m=>{ m.castShadow = true; return m; };

// ---- painting ----
// skin canvas: across = tail to nose. The top half is one side (back to belly); the other side mirrors it.
const SW = 1024, SH = 256;
function skins(paint,fine=1){
  const [c,g] = canvas(SW*fine,SH*2*fine), [bc,bg] = canvas(SW*fine,SH*2*fine);
  const [h,hg] = canvas(SW*fine,SH*fine), [b,hb] = canvas(SW*fine,SH*fine);
  hg.scale(fine,fine); hb.scale(fine,fine); g.scale(fine,fine); bg.scale(fine,fine);
  hb.fillStyle = '#808080'; hb.fillRect(0,0,SW,SH);
  paint(hg,hb);
  for(const [to,from] of [[g,h],[bg,b]]){ to.drawImage(from,0,0,SW,SH); to.save(); to.translate(0,SH*2); to.scale(1,-1); to.drawImage(from,0,0,SW,SH); to.restore(); }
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
const lowerFlank = (width,fullness,c)=>width*(1+fullness*Math.max(0,-c));
function loft(len,{wide,top,bot,mid=()=>0,bellyWidth},material,compact=false,jawLine=null){
  const NU = jawLine!==null ? 40 : compact ? 36 : 72, NV = jawLine!==null ? 32 : compact ? 24 : 40, pos = [], uv = [], index = [];
  for(let i=0;i<=NU;i++){
    const u = i/NU, centre = mid(u), width = Math.max(0.2,wide(u));
    const back = Math.max(0.2,top(u)), underside = Math.max(0.2,bot(u)), fullness = bellyWidth?.(u) ?? 0;
    for(let j=0;j<=NV;j++){
      const angle = j/NV*PI*2, c = Math.cos(angle);
      const height = centre+c*(c>=0?back:underside);
      const trim = jawLine===null ? 0 : Math.min(1,Math.max(0,(u-.66)/.16));
      pos.push((u-0.5)*len,Math.sin(angle)*lowerFlank(width,fullness,c),
        height+trim*trim*(3-2*trim)*Math.max(0,jawLine-height));
      uv.push(u,1-j/NV);
    }
  }
  for(let i=0;i<NU;i++) for(let j=0;j<NV;j++){
    const a = i*(NV+1)+j, b = a+NV+1;
    // The aquarium hull shows its outer skin with outward-facing normals.
    if(bellyWidth) index.push(a,b,a+1,b,b+1,a+1);
    else index.push(a,a+1,b,b,a+1,b+1);
  }
  if(jawLine!==null){
    for(const u of [0,1]){
      const center=pos.length/3, ring=u*NU*(NV+1);
      pos.push((u-.5)*len,0,u===1?Math.max(mid(u),jawLine):mid(u)); uv.push(u,.75);
      for(let j=0;j<NV;j++){
        if(u===0) index.push(center,ring+j,ring+j+1);
        else index.push(center,ring+j+1,ring+j);
      }
    }
  }
  const g = new T.BufferGeometry(); g.setIndex(index);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  if(jawLine!==null) g.userData.skinRows={count:NU+1,width:NV+1};
  return shadowed(new T.Mesh(g,material));
}
// a fin's skin: fine rays fanning from its root (bottom of the canvas) to its edge
function rays(inner,outer,ray,{spiky=0,dots,dotSize=1}={}){
  const [c,g] = canvas(256,256), l = g.createLinearGradient(0,256,0,0); l.addColorStop(0,inner); l.addColorStop(1,outer);
  g.fillStyle = l; g.beginPath(); g.moveTo(0,256); g.lineTo(0,14);
  for(let i=0;i<16;i++) g.quadraticCurveTo(i*16+8,spiky?34+spiky:-6,(i+1)*16,12);
  g.lineTo(256,256); g.fill();
  g.globalCompositeOperation = 'source-atop';
  for(let i=0;i<=22;i++){ const x = i/22*256; g.strokeStyle = ray; g.lineWidth = 3; g.beginPath(); g.moveTo(x,256); g.quadraticCurveTo(x-6,128,x,0); g.stroke();
    g.strokeStyle = '#ffffff55'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x+4,256); g.quadraticCurveTo(x-2,128,x+5,0); g.stroke(); }
  if(dots) for(let i=0;i<70;i++) oval(g,dots,rnd()*256,40+rnd()*200,3*dotSize,5*dotSize);
  return tex(c,true);
}
// a curved fin between its root and its edge (lists of [x,z] or [x,y,z]); it ripples as it swims
function fin(root,edge,map,opacity=0.93,compact=false,membrane=false){
  const path = list=>new T.CatmullRomCurve3(list.map(p=>p.length===2?new T.Vector3(p[0],0,p[1]):new T.Vector3(...p)));
  const a = path(root), b = path(edge), N = compact ? 16 : 24, M = compact ? 5 : 8, pos = [], uv = [], index = [];
  for(let i=0;i<=N;i++){ const s = i/N, p = a.getPoint(s), q = b.getPoint(s);
    const breadth=membrane ? Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z) : 0;
    for(let j=0;j<=M;j++){
      const r = j/M, bow = Math.sin(PI*r)*Math.sin(PI*s)*breadth*.075;
      pos.push(p.x+(q.x-p.x)*r,p.y+(q.y-p.y)*r+bow,p.z+(q.z-p.z)*r);
      uv.push(s,r);
    }
  }
  for(let i=0;i<N;i++) for(let j=0;j<M;j++){ const k = i*(M+1)+j, l = k+M+1; index.push(k,l,k+1, k+1,l,l+1); }
  const g = new T.BufferGeometry(); g.setIndex(index);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  const finish = membrane
    ? {map,side:T.DoubleSide,transparent:true,depthWrite:false,opacity,alphaTest:.08,
      roughness:.63,metalness:0,clearcoat:.10,envMapIntensity:.16,underwater:true,caustics:.65}
    : {map,side:T.DoubleSide,transparent:true,opacity,alphaTest:.15,roughness:.45,clearcoat:.4};
  const m = shadowed(new T.Mesh(g,mat(finish)));
  m.userData = {base:g.attributes.position.array.slice()};
  return m;
}

// A flipper has a broad root, a swept rounded tip and a curved cross section.
function flipper(length,thickness,side,map){
  const along=22, around=18, positions=[],uvs=[],index=[];
  for(let i=0;i<=along;i++){
    const t=i/along, chord=Math.max(.012,(.25+.46*Math.sin(PI*t))*(1-t**1.4));
    const section=Math.max(.012,.98*(1-t)**.8);
    for(let j=0;j<=around;j++){
      const a=2*PI*j/around, offset=Math.cos(a)*length*chord;
      positions.push(length*(.09-.97*t*t)+offset,side*(length*t*1.16-offset*.22),
        -length*(.01+.63*t*t)+thickness*Math.sin(a)*section*.51);
      uvs.push(j/around,t);
    }
  }
  for(let i=0;i<along;i++) for(let j=0;j<around;j++){
    const a=i*(around+1)+j,b=a+around+1;
    if(side>0) index.push(a,b,a+1,b,b+1,a+1);
    else index.push(a,a+1,b,b,a+1,b+1);
  }
  const geometry=new T.BufferGeometry();
  geometry.setIndex(index);
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  geometry.computeVertexNormals();
  return shadowed(new T.Mesh(geometry,mat({map,roughness:.53,metalness:0,clearcoat:.19,envMapIntensity:.19,underwater:true,caustics:.70})));
}
// a glassy eye looking out of one side: rim, coloured ring, dark middle and two glints
function eye(parent,x,y,z,r,side,iris,rim,aquarium=false){
  const e = new T.Group(); e.position.set(x,y,z); e.rotation.z = -side*0.18; parent.add(e);
  const disc = (colour,rad,depth,dx=0,dz=0,o)=>{ const m = new T.Mesh(new T.SphereGeometry(1,28,18),mat(Object.assign({color:colour},o)));
    m.scale.set(rad,rad*0.45,rad); m.position.set(dx,side*depth,dz); e.add(m); return m; };
  const ring = new T.Mesh(new T.TorusGeometry(r*1.0,r*0.09,10,32),mat({color:rim,roughness:0.5,clearcoat:0.2})); ring.rotation.x = PI/2; ring.position.y = side*r*0.12; e.add(ring);
  disc(iris,r,0,0,0,{roughness:0.15,clearcoat:1});
  disc('#0b0b0d',r*(aquarium?0.74:0.6),r*(aquarium?0.30:0.22),0,0,{roughness:aquarium?0.09:0.05,clearcoat:1});
  const glint = (dx,dz,s)=>{ const m = new T.Mesh(new T.SphereGeometry(s,10,8),new T.MeshBasicMaterial({color:'#fff'})); m.position.set(dx,side*r*0.52,dz); e.add(m); };
  glint(r*0.2,r*(aquarium?0.23:0.24),r*(aquarium?0.11:0.14)); glint(-r*0.2,-r*0.18,r*0.07);
  e.userData.side = side; return e;
}
const look = new T.Vector3();
const facing = eyes=>eyes.forEach(e=>{ e.parent.updateWorldMatrix(true,false); e.visible = look.set(0,e.userData.side,0).transformDirection(e.parent.matrixWorld).z>-0.2; });
function tube(points,r,colour){ const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),16,r,8),mat({color:colour})); return shadowed(m); }

function refreshSkinNormals(geometry){
  geometry.computeVertexNormals();
  const {count,width}=geometry.userData.skinRows;
  const normals=geometry.attributes.normal;
  // The texture has a seam at the dorsal line; the light should cross it smoothly.
  for(let row=0;row<count;row++){
    const a=row*width,b=a+width-1;
    const nx=normals.getX(a)+normals.getX(b),ny=normals.getY(a)+normals.getY(b),nz=normals.getZ(a)+normals.getZ(b);
    const length=Math.hypot(nx,ny,nz)||1;
    normals.setXYZ(a,nx/length,ny/length,nz/length);
    normals.setXYZ(b,nx/length,ny/length,nz/length);
  }
  normals.needsUpdate=true;
}

// ---- the swimming fish: body and everything on it wave together; it leans into turns ----
function swimmer(o,build){
  const group = new T.Group(), inner = new T.Group(); group.add(inner);
  const {body,parts,fins,flaps,poseMouth,intake} = build(inner);
  const eyes = []; inner.traverse(m=>{ if(m.userData.side) eyes.push(m); });
  const base = body.geometry.attributes.position.array.slice(), L = o.len;
  const wave = (x,phase,amp)=>{ const back = 0.5-x/L; return Math.sin(phase-back*4.2)*amp*back*back*L; };
  const bankLimit = o.aquarium ? 0.24 : 0.5;
  let phase = rnd()*6, last = null, bank = 0, tick = 0;
  return Object.assign(o,{obj:group, real:true, intake, animate(dt,swim,s,measureBounds){
    phase += dt*(o.aquarium ? (o.motion?.beats??4.4)+swim*8 : 3+swim*9); water.value += dt/all;
    const amp = ((o.aquarium ? 0.078 : 0.06)+swim*0.07)*(o.bodyWave??1);
    if(s && dt>0){ if(last!==null){ const turn = Math.atan2(Math.sin(s.h-last),Math.cos(s.h-last))/dt; bank += (Math.max(-bankLimit,Math.min(bankLimit,turn*0.18))-bank)*Math.min(1,dt*5); } last = s.h; }
    inner.rotation.x = bank+Math.sin(phase*0.5)*0.05;
    const p = body.geometry.attributes.position, a = p.array;
    const gulp = s?.gulp || 0, swell = Math.sin(PI*gulp)*.24;
    for(let i=0;i<a.length;i+=3){
      const bend=wave(base[i],phase,amp);
      a[i+1] = base[i+1]+bend*(o.fluke?.31:1);
      if(intake){
        // A brief bulge travels back along the underside after the food is inside.
        const neck = base[i+2]<0 ? Math.max(0,1-Math.abs(base[i]/L-(.30-.26*gulp))/.18) : 0;
        a[i+2] = base[i+2]*(1+swell*neck)+(o.fluke?bend*.80:0);
      }
    }
    p.needsUpdate = true;
    if(intake && tick%3===0) refreshSkinNormals(body.geometry);
    if(measureBounds) body.geometry.computeBoundingBox();
    for(const m of fins){ const q = m.geometry.attributes.position, v = q.array, b = m.userData.base, uv = m.geometry.attributes.uv.array;
      for(let i=0,k=0;i<v.length;i+=3,k+=2){ const r = uv[k+1];
        const bend=wave(Math.max(-L*.75,b[i]),phase,amp);
        const flutter=Math.sin(phase*1.6-uv[k]*5-r*2)*r*r*L*.018;
        v[i+1] = b[i+1]+bend*(o.fluke?.31:1)+flutter;
        if(o.aquarium){
          const tailBeat=m===fins[0] ? Math.sin(phase-1.6*r)*r*r*L*(o.fluke?.055:.035) : 0;
          v[i+2]=b[i+2]+tailBeat+(o.fluke?bend*.80:0);
        }
      }
      q.needsUpdate = true; if(tick%3===0) m.geometry.computeVertexNormals();
      if(measureBounds) m.geometry.computeBoundingBox();
    }
    tick++;
    for(const [m,x,y] of parts) m.position.y = y+wave(x,phase,amp);
    for(const [m,side] of flaps){
      const beat = phase*(o.motion?.finBeat??.9)+(o.aquarium ? side*.38 : 0);
      m.rotation.z = side*(0.28+Math.sin(beat)*(o.aquarium ? 0.34 : 0.22));
      if(o.aquarium){
        m.rotation.x = side*(0.12+Math.sin(beat)*0.29);
        m.rotation.y = Math.cos(beat)*0.24;
      }
    }
    if(poseMouth) poseMouth(s?.mouthOpen||0);
    if(!o.aquarium) facing(eyes);
  }});
}
let all = 1; // how many friends share the water clock

function arowana(){
  const L = 300, X = u=>(u-0.5)*L, deep = f=>u=>f(u)*1.2;
  const wide = curve([[0,3],[0.15,10],[0.4,19],[0.65,23],[0.82,22],[0.93,16],[1,4]]);
  const top = deep(curve([[0,10],[0.15,17],[0.4,27],[0.65,31],[0.82,28],[0.93,20],[1,9]]));
  const bot = deep(curve([[0,10],[0.15,21],[0.4,39],[0.65,45],[0.82,38],[0.93,21],[1,2]]));
  const skin = skins((g,b)=>{
    bands(g,[[0,'#33300e'],[0.14,'#6a520e'],[0.36,'#a87a12'],[0.6,'#d6a830'],[0.82,'#c8a448'],[1,'#94803c']]);
    scales(g,b,{rx:36,ry:28,from:40,to:760,edge:'#5c430e99',shine:'#ffe680aa',top:6});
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
    const body = loft(L,{wide,top,bot},mat(Object.assign({color:'#ffffff',metalness:0.3,roughness:0.36,envMapIntensity:0.18},skin))); inner.add(body);
    const fins = [
      fin([[X(0.03),8],[X(0),0],[X(0.03),-8]],[[X(0)-30,34],[X(0)-58,0],[X(0)-30,-34]],rosy),
      fin([[X(0.04),top(0.04)-2],[X(0.2),top(0.2)-2],[X(0.36),top(0.36)-3]],[[X(0.0)-18,top(0)+18],[X(0.13),top(0.13)+25],[X(0.34),top(0.34)+3]],dark),
      fin([[X(0.04),-bot(0.04)+2],[X(0.28),-bot(0.28)+2],[X(0.54),-bot(0.54)+3]],[[X(0)-18,-bot(0)-18],[X(0.18),-bot(0.18)-27],[X(0.52),-bot(0.52)-4]],dark)];
    const parts = [], flaps = [];
    for(const side of [-1,1]){
      const pec = new T.Group(); pec.position.set(X(0.72),side*wide(0.72)*0.85,-bot(0.72)*0.62);
      const f = fin([[6,0,3],[0,0,-2],[-8,0,-8]],[[-26,side*14,-18],[-74,side*24,-30],[-60,side*14,-6]],flesh); pec.add(f); inner.add(pec); parts.push([pec,X(0.72),pec.position.y]); flaps.push([pec,side]);
      const z = 7, u = 0.905, y = wide(u)*Math.sqrt(1-Math.pow(z/top(u),2));
      parts.push([eye(inner,X(u),side*y*0.96,z,12.5,side,'#f0b020','#4a3608'),X(u),side*y*0.94]);
      const bar = tube([[X(0.99),side*3,7],[X(1)+16,side*9,6],[X(1)+25,side*16,-2]],1.6,'#a88a34'); inner.add(bar); parts.push([bar,X(1),0]);
    }
    inner.add(...fins);
    return {body,parts,fins,flaps};
  });
}

let flowerhornSkin;
function flowerhorn(feeding=false){
  const L = 215, X = u=>(u-0.5)*L;
  const jawSpec = {len:L,head:'flowerhorn',width:.125,jaw:.23,teeth:4,colours:['#b72843','#dc5159','#f09a86']};
  const wide = curve([[0,4],[0.1,8],[0.3,20],[0.5,28],[0.66,29],[0.8,29],[0.9,23],[0.96,12],[1,2]]);
  const top = curve([[0,14],[0.1,17],[0.3,41],[0.5,55],[0.65,55],[0.72,54],[0.8,52],[0.86,44],[0.91,33],[0.95,23],[0.98,15],[1,6]]);
  const bot = curve([[0,14],[0.1,16],[0.3,39],[0.5,50],[0.65,49],[0.78,42],[0.9,26],[0.96,17],[1,8]]);
  const skin = flowerhornSkin ??= skins((g,b)=>{
    bands(g,[[0,'#7a0c26'],[0.18,'#c41e38'],[0.45,'#dc3440'],[0.7,'#ea6058'],[1,'#f09a86']]);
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
  const back = rays('#c22a44','#8a5090','#4a2a70cc',{dots:'#aee0ffcc'}), tailskin = rays('#e03c58','#a83a70','#7a1c48bb',{dots:'#cfe9ffcc'}), pale = rays('#f58a86','#f7b6a8','#b8405899');
  const rig = {name:feeding?'flowerhorn-cichlid':'flowerhorn',len:L,wide:68,tilt:1.22,speed:0.85};
  if(feeding) Object.assign(rig,{aquarium:true,mouthReach:L*.48});
  return swimmer(rig,inner=>{
    const body = loft(L,{wide,top,bot},mat({color:'#ffffff',...skin}),false,feeding?mouthLine(jawSpec):null); inner.add(body);
    { const [hc,hg] = canvas(512,256), l = hg.createLinearGradient(0,0,0,256); l.addColorStop(0,'#f0405a'); l.addColorStop(0.5,'#d82c48'); l.addColorStop(1,'#d23c4c'); hg.fillStyle = l; hg.fillRect(0,0,512,256);
      hg.strokeStyle = '#ffc4bcaa'; hg.lineWidth = 3;
      for(let x=0,n=0;x<=520;x+=27,n++) for(let y=(n%2)*16;y<230;y+=32){ hg.beginPath(); for(let i=0;i<=6;i++) hg.lineTo(x+Math.cos(i*PI/3)*18,y+Math.sin(i*PI/3)*18); hg.stroke(); }
      const map = tex(hc,true), hump = shadowed(new T.Mesh(new T.SphereGeometry(1,48,32),mat({map,bumpMap:map,bumpScale:0.8,roughness:0.32})));
      hump.name = 'Flowerhorn crown';
      hump.rotation.x = PI/2; hump.scale.set(35,32,29); hump.position.set(X(0.83),0,40); inner.add(hump); humpAt = [hump,X(0.83),0]; }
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
    const lips = feeding ? [[2.8,-1,'#e8636c']] : [[2.8,-1,'#e8636c'],[2.4,-8,'#d65562']];
    for(const [r,z,c] of lips){
      const m = tube([[X(0.96),-7,z-2],[X(1)+1,0,z],[X(0.96),7,z-2]],r,c);
      inner.add(m);
      parts.push([m,X(1),0]);
    }
    const jaw = feeding ? wideJaw(inner,jawSpec,wide) : null;
    parts.push(humpAt); inner.add(...fins);
    return {body,parts,fins,flaps,poseMouth:jaw?.pose,intake:jaw?.intake};
  });
}

// ---- one continuous surface: rounded shapes melted into each other, then skinned ----
const blobs = {};
function blob(key,parts,k,step,lo,hi){
  if(blobs[key]) return blobs[key];
  const dist = (x,y,z)=>{ let d = 1e9;
    for(const p of parts){ let e;
      if(p.length===6){ const a = (x-p[0])/p[3], b = (y-p[1])/p[4], c = (z-p[2])/p[5], k0 = Math.hypot(a,b,c), k1 = Math.hypot(a/p[3],b/p[4],c/p[5]); e = k1 ? k0*(k0-1)/k1 : -p[3]; }
      else{ const ax = p[3]-p[0], ay = p[4]-p[1], az = p[5]-p[2], t = Math.max(0,Math.min(1,((x-p[0])*ax+(y-p[1])*ay+(z-p[2])*az)/(ax*ax+ay*ay+az*az))); e = Math.hypot(x-p[0]-ax*t,y-p[1]-ay*t,z-p[2]-az*t)-(p[6]+(p[7]-p[6])*t); }
      const h = Math.max(k-Math.abs(d-e),0)/k; d = Math.min(d,e)-h*h*k*0.25; }
    return d; };
  const n = [0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/step)+1), [nx,ny,nz] = n, val = new Float32Array(nx*ny*nz), at = (i,j,l)=>i+nx*(j+ny*l);
  for(let l=0;l<nz;l++) for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) val[at(i,j,l)] = dist(lo[0]+i*step,lo[1]+j*step,lo[2]+l*step);
  const cell = new Int32Array(nx*ny*nz).fill(-1), pos = [], nor = [], uv = [], index = [];
  for(let l=0;l<nz-1;l++) for(let j=0;j<ny-1;j++) for(let i=0;i<nx-1;i++){
    let sx = 0, sy = 0, sz = 0, c = 0;
    for(let a=0;a<8;a++) for(const bit of [1,2,4]){ if(a&bit) continue; const b = a|bit;
      const va = val[at(i+(a&1),j+(a>>1&1),l+(a>>2))], vb = val[at(i+(b&1),j+(b>>1&1),l+(b>>2))];
      if((va<0)===(vb<0)) continue; const t = va/(va-vb);
      sx += (a&1)+((b&1)-(a&1))*t; sy += (a>>1&1)+((b>>1&1)-(a>>1&1))*t; sz += (a>>2)+((b>>2)-(a>>2))*t; c++; }
    if(!c) continue;
    const x = lo[0]+(i+sx/c)*step, y = lo[1]+(j+sy/c)*step, z = lo[2]+(l+sz/c)*step, e = 0.6;
    cell[at(i,j,l)] = pos.length/3; pos.push(x,y,z);
    const g = new T.Vector3(dist(x+e,y,z)-dist(x-e,y,z), dist(x,y+e,z)-dist(x,y-e,z), dist(x,y,z+e)-dist(x,y,z-e)).normalize(); nor.push(g.x,g.y,g.z);
  }
  const quad = (a,b,c,d,flip)=>{ if(a<0||b<0||c<0||d<0) return; if(flip) index.push(a,c,b, a,d,c); else index.push(a,b,c, a,c,d); };
  for(let l=1;l<nz-1;l++) for(let j=1;j<ny-1;j++) for(let i=1;i<nx-1;i++){
    const v = val[at(i,j,l)]<0;
    if(v!==(val[at(i+1,j,l)]<0)) quad(cell[at(i,j-1,l-1)],cell[at(i,j,l-1)],cell[at(i,j,l)],cell[at(i,j-1,l)],!v);
    if(v!==(val[at(i,j+1,l)]<0)) quad(cell[at(i-1,j,l-1)],cell[at(i-1,j,l)],cell[at(i,j,l)],cell[at(i,j,l-1)],!v);
    if(v!==(val[at(i,j,l+1)]<0)) quad(cell[at(i-1,j-1,l)],cell[at(i,j-1,l)],cell[at(i,j,l)],cell[at(i-1,j,l)],!v);
  }
  const g = new T.BufferGeometry(); g.setIndex(index);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new T.Float32BufferAttribute(nor,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv.length?uv:new Array(pos.length/3*2).fill(0),2));
  return blobs[key] = g;
}
// lay a flat painting on a surface, seen from the side (x,z) or from above (x,y)
function laid(g,lo,hi,axis){ const p = g.attributes.position, uv = g.attributes.uv; for(let i=0;i<p.count;i++) uv.setXY(i,(p.getX(i)-lo[0])/(hi[0]-lo[0]),((axis===2?p.getZ(i):p.getY(i))-lo[axis])/(hi[axis]-lo[axis])); return g; }

// ---- ducks: body, neck, head and tail are one shape; the painting goes on from the side ----
function duck(name){
  const baby = name!=='duck', group = new T.Group(), inner = new T.Group(); group.add(inner);
  const lo = [-82,-38,-30], hi = [84,38,72], W = 1024, H = 640, X = x=>(x-lo[0])/(hi[0]-lo[0])*W, Y = z=>H-(z-lo[2])/(hi[2]-lo[2])*H;
  const parts = baby ? [[-8,0,2,42,32,27],[14,0,4,28,28,24],[-36,0,8,-60,0,22,15,3],[18,0,12,32,0,32,21,18],[36,0,39,24,22,23]]
    : [[-10,0,2,52,33,26],[20,0,3,30,29,24],[-42,0,8,-76,0,24,18,2],[26,0,6,44,0,32,19,11],[44,0,32,54,0,50,11,11.5],[60,0,53,18,14.5,14.5]];
  const coat = painted(baby?'down':'mallard',W,H,(g)=>{
    const path = pts=>{ g.beginPath(); pts.forEach(([x,z],i)=>i?g.lineTo(X(x),Y(z)):g.moveTo(X(x),Y(z))); };
    const feather = (x,z,r,fill,edge)=>{ const px = X(x), py = Y(z), k = r*W/(hi[0]-lo[0]); g.beginPath(); g.moveTo(px+k,py); g.quadraticCurveTo(px,py-k*0.9,px-k,py); g.quadraticCurveTo(px,py+k*0.9,px+k,py); g.fillStyle = fill; g.fill(); g.strokeStyle = edge; g.lineWidth = 2.5; g.stroke(); };
    const wing = (c,f,line)=>{ g.beginPath(); g.moveTo(X(c[0]),Y(c[1])); g.bezierCurveTo(X(c[0]-12),Y(c[1]+18),X(c[2]+18),Y(c[3]+16),X(c[2]),Y(c[3])); g.bezierCurveTo(X(c[2]+22),Y(c[3]-16),X(c[0]-14),Y(c[1]-22),X(c[0]),Y(c[1])); g.closePath(); if(f){ g.fillStyle = f; g.fill(); } g.strokeStyle = line; g.lineWidth = 7; g.stroke(); };
    if(baby){
      bands(g,[[0,'#ffd42a'],[0.55,'#ffd83a'],[0.8,'#ffe680'],[1,'#fff0a8']],W,H);
      g.lineWidth = 2; for(let i=0;i<5200;i++){ const x = rnd()*W, y = rnd()*H; g.strokeStyle = i%2?'#fff6b8aa':'#e09a0a77'; g.beginPath(); g.moveTo(x,y); g.lineTo(x-12,y+rnd()*8-4); g.stroke(); }
      glow(g,X(34),Y(34),90,70,'#ffb02066'); wing([10,6,-36,6],null,'#d8920acc'); return; }
    bands(g,[[0,'#4a3222'],[0.45,'#6a4a32'],[0.62,'#8a6c50'],[0.78,'#c4b49a'],[1,'#e4dccb']],W,H);
    for(let z=24,row=0;z>-22;z-=5.2,row++) for(let x=-66+(row%2)*4;x<34;x+=8){ const px = x+rnd()*3-1.5, pz = z+rnd()*3-1.5; feather(px,pz,5.4,rnd()<0.5?'#74543a':'#8c6c4e','#c8a882aa'); oval(g,'#33200f',X(px)-4,Y(pz),7,3.5); }
    glow(g,X(34),Y(2),165,150,'#6e2614ff'); glow(g,X(38),Y(6),120,120,'#74281add'); for(let i=0;i<420;i++) oval(g,i%2?'#a2543699':'#3c140a99',X(20+rnd()*30),Y(-16+rnd()*40),4,2.5);
    wing([20,10,-64,16],'#6c4c34','#2a180a'); g.save(); wing([20,10,-64,16],null,'#00000000'); g.clip();
    for(let x=10,k=0;x>-30;x-=9,k++) for(let z=(k%2)*3-6;z<28;z+=6) feather(x,z,6,'#7a5a40','#d8c0a0');
    for(let z=-4;z<24;z+=4.6){ feather(-42,z,22,z<6?'#e2d6c0':'#47321f','#cbb392'); }
    path([[-14,4],[-44,4],[-48,-4],[-18,-4]]); g.fillStyle = '#f6f2e8'; g.fill(); path([[-16,2.5],[-43,2.5],[-45,-2.5],[-19,-2.5]]); g.fillStyle = '#2257d8'; g.fill(); g.restore();
    glow(g,X(-62),Y(16),110,70,'#171316ff'); path([[-64,14],[-82,30],[-82,14],[-66,6]]); g.fillStyle = '#f4efe2'; g.fill();
    // green head, white collar, brown breast below it
    g.save(); path([[29,27],[56,33],[84,38],[84,72],[34,72],[30,45]]); g.closePath(); const l = g.createLinearGradient(X(36),Y(68),X(70),Y(30)); l.addColorStop(0,'#0b3a26'); l.addColorStop(0.45,'#1c8c50'); l.addColorStop(1,'#0e5034'); g.fillStyle = l; g.fill(); g.restore();
    g.strokeStyle = '#f6f2e8'; g.lineWidth = 17; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(30),Y(26.5)); g.quadraticCurveTo(X(43),Y(27),X(57),Y(33)); g.stroke(); });
  const body = shadowed(new T.Mesh(laid(blob(baby?'duckling':'duck',parts,baby?10:9,1.7,lo,hi),lo,hi,2),mat({map:coat.map,bumpMap:coat.bumpMap,bumpScale:0.8,roughness:0.7,clearcoat:0.12,envMapIntensity:0.12})));
  inner.add(body);
  const bill = loft(30,{wide:curve([[0,9],[0.5,8],[0.85,7],[1,1.5]]),top:curve([[0,7],[0.5,3.5],[0.85,2.5],[1,1]]),bot:curve([[0,5],[0.5,3],[0.85,2],[1,1]])},mat({color:baby?'#f07c14':'#eea818',roughness:0.45}));
  bill.position.set(baby?66:86,0,baby?36:49); bill.rotation.y = 0.14; if(baby) bill.scale.set(0.8,1,1); inner.add(bill);
  const eyes = [-1,1].map(s=>baby ? eye(inner,47,s*19.5,45,5.6,s,'#241405','#e0a818') : eye(inner,64,s*13.4,57,4,s,'#3a2410','#0c2c1e'));
  const wake = [0,1].map(()=>{ const m = new T.Mesh(new T.RingGeometry(0.93,1,64),new T.MeshBasicMaterial({color:'#eafeff',transparent:true,depthWrite:false})); m.position.z = -14; group.add(m); return m; });
  if(baby) group.children.forEach(c=>c.scale.multiplyScalar(0.55));
  group.userData.wake = wake;
  let t = rnd()*6;
  return {name, obj:group, len:baby?82:150, wide:baby?25:45, tilt:1.12, speed:baby?1:0.8, floats:true, real:true, animate(dt,swim){
    t += dt*(2+swim*6); water.value += dt/all;
    inner.position.z = Math.sin(t)*2.5; inner.rotation.x = Math.sin(t*0.7)*0.05; inner.rotation.y = Math.sin(t*1.3)*swim*0.04;
    facing(eyes);
    wake.forEach((m,i)=>{ const k = (t*0.12+i*0.5)%1, b = baby?0.55:1; m.scale.set((62+k*40)*b,(24+k*30)*b,1); m.material.opacity = 0.45*(1-k); }); }};
}

// ---- helpers for the rest of the friends ----
const V = (x,y,z)=>new T.Vector3(x,y,z);
// a soft tube of changing thickness along a path; radius(u) gives [sideways, up]
function sweep(points,radius,material,NU=40,NV=24){
  const path = points.getPoint ? points : new T.CatmullRomCurve3(points.map(p=>V(...p))), pos = [], uv = [], index = [], Z = V(0,0,1);
  let side = V(0,1,0);
  for(let i=0;i<=NU;i++){ const u = i/NU, p = path.getPoint(u), d = path.getTangent(u);
    const s = new T.Vector3().crossVectors(Z,d); if(s.lengthSq()>0.02){ s.normalize(); if(s.dot(side)<0) s.negate(); side = s; }
    const up = new T.Vector3().crossVectors(d,side).normalize();
    const [a1,a2] = radius(u);
    for(let j=0;j<=NV;j++){ const a = j/NV*PI*2, c = Math.cos(a)*a2, n = Math.sin(a)*a1; pos.push(p.x+up.x*c+side.x*n, p.y+up.y*c+side.y*n, p.z+up.z*c+side.z*n); uv.push(u,1-j/NV); } }
  for(let i=0;i<NU;i++) for(let j=0;j<NV;j++){ const a = i*(NV+1)+j, b = a+NV+1; index.push(a,a+1,b, b,a+1,b+1); }
  const g = new T.BufferGeometry(); g.setIndex(index); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.computeVertexNormals();
  // faces must point outwards
  const i = Math.floor(NU/2), at = i*(NV+1), c = path.getPoint(i/NU), P = g.attributes.position, N = g.attributes.normal;
  if(N.getX(at)*(P.getX(at)-c.x)+N.getY(at)*(P.getY(at)-c.y)+N.getZ(at)*(P.getZ(at)-c.z)<0){ const ix = g.index.array; for(let k=0;k<ix.length;k+=3){ const t = ix[k+1]; ix[k+1] = ix[k+2]; ix[k+2] = t; } g.computeVertexNormals(); }
  return shadowed(new T.Mesh(g,material));
}
// a painted picture and the same picture used as raised detail; made once and shared by twins
const made = {};
function painted(key,w,h,paint){
  if(!made[key]){ const [c,g] = canvas(w,h); paint(g,w,h); const [b,bg] = canvas(w,h); bg.filter = 'grayscale(1) contrast(1.4)'; bg.drawImage(c,0,0); made[key] = {map:tex(c,true),bumpMap:tex(b),bumpScale:1.2}; }
  return made[key];
}
const solid = (parent,m,x=0,y=0,z=0)=>{ m.position.set(x,y,z); parent.add(m); return m; };
const lump = (parent,colour,rx,ry,rz,x,y,z,o)=>{ const m = shadowed(new T.Mesh(new T.SphereGeometry(1,24,16),mat(Object.assign({color:colour},o)))); m.scale.set(rx,ry,rz); return solid(parent,m,x,y,z); };
const speckle = (g,w,h,colour,n,r)=>{ for(let i=0;i<n;i++) oval(g,colour,rnd()*w,rnd()*h,r*(0.5+rnd()),r*(0.5+rnd())); };

// ---- the other fish, all built the same careful way ----
function fish(o){
  const L = o.len, X = u=>(u-0.5)*L, wide = curve(o.wide), top = curve(o.top), bot = curve(o.bot);
  const compact = Boolean(o.mouth || o.jaw);
  const rig = {name:o.name,len:L,wide:o.reach,tilt:o.tilt,speed:o.speed,aquarium:o.aquarium,bodyWave:o.bodyWave,fluke:o.fluke,motion:o.motion};
  if(compact) rig.mouthReach = o.mouthReach ?? L*0.51;
  return swimmer(rig,inner=>{
    if(!made[o.skin]){
      made[o.skin]=skins(o.paint,o.fine||1);
      if(o.relief) stampSkinRelief(made[o.skin].bumpMap,o.relief);
      if(o.skinPanel!==undefined) stampSkinDetail(made[o.skin],o.skinPanel);
    }
    const skin = made[o.skin], finish = {color:'#ffffff',metalness:o.metal??0.1,roughness:0.34};
    if(o.pearlescent) Object.assign(finish,{roughness:0.34,clearcoat:0.52,emissive:'#ffffff',emissiveMap:skin.map,emissiveIntensity:0.10});
    const body = loft(L,{wide,top,bot,mid:o.mid,bellyWidth:o.bellyWidth},mat({...finish,...skin,...o.finish}),compact,o.jawLine); inner.add(body);
    const fins = o.fins({X,top,bot}), parts = [], flaps = [], e = o.eye;
    for(const side of [-1,1]){
      const u = o.pec||0.68, pec = new T.Group();
      const pectoralWidth = o.bellyWidth ? lowerFlank(wide(u),o.bellyWidth(u),-0.5)*Math.sqrt(0.75) : wide(u)*0.9;
      pec.position.set(X(u),side*pectoralWidth,-bot(u)*0.5);
      const length = L*(o.pectoral||0.11);
      if(o.finThickness) pec.add(flipper(length,o.finThickness,side,o.pale));
      else pec.add(fin([[length*.25,0,length*.2],[0,0,0],[-length*.25,0,-length*.3]],
        [[-length*.8,side*length*.45,length*.3],[-length*1.5,side*length*.6,-length*.4],[-length,side*length*.3,-length*.9]],o.pale,.8,compact));
      inner.add(pec); parts.push([pec,X(u),pec.position.y]); flaps.push([pec,side]);
      if(e){
        const y = side*wide(e.u)*Math.sqrt(Math.max(0.1,1-Math.pow(e.z/top(e.u),2)))*(o.aquarium?1:0.93);
        parts.push([eye(inner,X(e.u),y,e.z,e.r,side,e.iris,e.rim,o.aquarium),X(e.u),y]);
      }
      if(o.barbel){ const b = tube([[X(0.985),side*3,-2],[X(1)+L*0.03,side*L*0.05,-4],[X(1)+L*0.035,side*L*0.085,-9]],L*0.006,o.barbel); inner.add(b); parts.push([b,X(1),0]); }
    }
    if(o.more) o.more(inner,parts,{X,top,bot,wide});
    const jaw = o.jaw?.(inner,wide);
    const poseMouth = jaw?.pose || (o.mouth ? feedingMouth(inner,L,o.mouth) : null);
    inner.add(...fins);
    return {body,parts,fins,flaps,poseMouth,intake:jaw?.intake};
  });
}

// The lower lip hinges behind the nose. A recessed inner surface appears between the lips.
function feedingMouth(parent,len,[upper,lower]){
  const lip = len*0.011, half = len*0.033, front = len*0.51;
  const bridge = (x,z)=>[[x-len*0.032,-half,z],[x,0,z],[x-len*0.032,half,z]];
  parent.add(tube(bridge(front,0),lip,upper));
  const jaw = new T.Group();
  jaw.name = 'Feeding jaw';
  jaw.position.set(len*0.405,0,-lip);
  jaw.add(tube(bridge(front-jaw.position.x,-lip*0.35),lip,lower));
  parent.add(jaw);
  const cavity = lump(parent,'#391d19',len*0.055,half*0.81,lip,front-len*0.039,0,-lip);
  cavity.visible = false;
  return amount=>{
    jaw.rotation.y = amount*0.9;
    cavity.scale.z = lip+amount*len*0.030;
    cavity.rotation.y = jaw.rotation.y*0.48;
    cavity.position.z = -lip-amount*len*0.028;
    cavity.visible = amount>0.08;
  };
}
const shape = (len,w,h)=>({wide:[[0,len*0.012],[0.12,w*0.34],[0.4,w*0.85],[0.64,w],[0.82,w*0.86],[0.94,w*0.55],[1,w*0.14]],
  top:[[0,h*0.3],[0.12,h*0.36],[0.4,h*0.92],[0.62,h],[0.82,h*0.78],[0.94,h*0.46],[1,h*0.1]],
  bot:[[0,h*0.3],[0.12,h*0.36],[0.4,h*0.86],[0.62,h*0.94],[0.82,h*0.7],[0.94,h*0.4],[1,h*0.14]]});
// tail, back fin and belly fin from a few sizes
const standard = (o,skin,tailSkin)=>({X,top,bot})=>{ const L = X(1)-X(0), t = L*o.tail, h = o.back;
  return [
    fin([[X(0.035),top(0.035)*0.8],[X(o.fork),0],[X(0.035),-bot(0.035)*0.8]],[[X(0)-t,t*0.85],[X(0)-t*o.notch,0],[X(0)-t,-t*0.85]],tailSkin),
    fin([[X(0.28),top(0.28)-2],[X(0.46),top(0.46)-2],[X(0.66),top(0.66)-2]],[[X(0.16),top(0.28)+h*0.6],[X(0.4),top(0.46)+h],[X(0.67),top(0.66)+h*0.25]],skin),
    fin([[X(0.17),-bot(0.17)+2],[X(0.27),-bot(0.27)+2],[X(0.36),-bot(0.36)+2]],[[X(0.07),-bot(0.17)-h*0.7],[X(0.2),-bot(0.27)-h*0.65],[X(0.36),-bot(0.36)-h*0.15]],skin)];
};
const fishGill = (g,b,x,colour)=>{ g.globalAlpha = 0.7; gill(g,b,x,colour); g.globalAlpha = 1; };
const fishMouth = (g,colour)=>{ g.strokeStyle = colour; g.lineWidth = 5; g.beginPath(); g.moveTo(SW,150); g.quadraticCurveTo(990,156,962,178); g.stroke(); };

function koi(name,len,speed,patches){
  const fs = rays('#fbf4e8','#fffdf6','#b8908099');
  return fish({name,skin:name,len,speed,reach:len*0.26,tilt:0.55,barbel:'#e6c9a0',pale:fs,...shape(len,len*0.125,len*0.13),
    eye:{u:0.875,z:len*0.035,r:len*0.035,iris:'#d8b060',rim:'#c9b590'},
    paint(g,b){ bands(g,[[0,'#bdb7a8'],[0.25,'#e6e1d4'],[0.7,'#f1ede3'],[1,'#d2ccbe']]);
      for(const [c,x,y,rx,ry] of patches){ oval(g,c,x,y,rx,ry); for(let i=0;i<14;i++){ const a = i/14*PI*2; oval(g,c,x+Math.cos(a)*rx*0.9,y+Math.sin(a)*ry*0.9,rx*(0.16+rnd()*0.2),ry*(0.18+rnd()*0.22)); } }
      scales(g,b,{rx:26,ry:17,from:40,to:760,edge:'#00000030',shine:'#ffffff55'}); glow(g,500,100,380,40,'#ffffff22');
      fishGill(g,b,785,'#a86a4a'); fishMouth(g,'#a86a4a'); },
    fins:standard({tail:0.22,back:len*0.09,fork:0.01,notch:0.3},fs,fs)});
}
function goldfish(){
  const L = 165, s = rays('#f56a10','#ffc870','#c2400a99'), tail = rays('#ff7a18','#ffd9a0','#d0500a88');
  return fish({name:'goldfish',skin:'goldfish',len:L,speed:1.15,reach:45,tilt:0.85,metal:0.25,pale:rays('#ff9a3c','#ffe0b0','#d0600a77'),...shape(L,22,30),
    eye:{u:0.87,z:8,r:8,iris:'#f2b030',rim:'#e88a20'},
    paint(g,b){ bands(g,[[0,'#c23404'],[0.3,'#f05a06'],[0.66,'#fa7a10'],[0.86,'#ffc070'],[1,'#ffe0b8']]);
      for(const [x,y,rx,ry] of [[210,110,70,70],[520,170,90,60],[700,90,45,55]]){ glow(g,x,y,rx*1.3,ry*1.3,'#fff6e8ff'); oval(g,'#fff4e4',x,y,rx*0.75,ry*0.7); }
      0;
      scales(g,b,{rx:30,ry:19,from:40,to:750,edge:'#a5330399',shine:'#ffe9a0aa'}); fishGill(g,b,775,'#b03c04'); fishMouth(g,'#a03004'); },
    fins:({X,top,bot})=>[
      fin([[X(0.04),10],[X(0.01),0],[X(0.04),-10]],[[X(0)-58,48],[X(0)-24,4],[X(0)-58,-48]],tail,0.88),
      fin([[X(0.05),8],[X(0.02),2],[X(0.05),-2]],[[X(0)-46,30,14],[X(0)-30,18,2],[X(0)-42,14,-22]],tail,0.7),
      fin([[X(0.3),top(0.3)-2],[X(0.5),top(0.5)-2],[X(0.68),top(0.68)-2]],[[X(0.1),top(0.3)+26],[X(0.42),top(0.5)+30],[X(0.68),top(0.68)+5]],s),
      fin([[X(0.2),-bot(0.2)+2],[X(0.3),-bot(0.3)+2],[X(0.4),-bot(0.4)+2]],[[X(0.04),-bot(0.2)-24],[X(0.2),-bot(0.3)-20],[X(0.4),-bot(0.4)-4]],s)]});
}
function angelfish(name,speed){
  const L = 92, black = rays('#3a3638','#e8e2cc','#2a262a99'), pale = rays('#d8d0b4','#f6f2e0','#8a826a77');
  return fish({name,skin:'angel',fine:0.75,len:L,speed,reach:44,tilt:1.28,metal:0.3,pec:0.62,pale,
    wide:[[0,1.5],[0.12,4],[0.4,9],[0.65,10],[0.82,8],[0.94,5],[1,1]],
    top:[[0,8],[0.12,11],[0.34,31],[0.52,39],[0.7,30],[0.86,17],[1,2]], bot:[[0,8],[0.12,11],[0.34,30],[0.52,36],[0.7,26],[0.86,13],[1,4]],
    eye:{u:0.83,z:5,r:6,iris:'#e04a20',rim:'#c8b880'},
    paint(g,b){ bands(g,[[0,'#8a7c3c'],[0.3,'#d8c884'],[0.7,'#eeeadc'],[1,'#c4c0ac']]); glow(g,880,30,200,80,'#f2c850ee');
      scales(g,b,{rx:18,ry:12,from:40,to:760,edge:'#77705a33',shine:'#ffffff55'});
      for(const [x,w] of [[90,40],[300,88],[610,70],[880,30]]){ g.fillStyle = '#1b191ee8'; g.beginPath(); g.moveTo(x,0); g.quadraticCurveTo(x+w*0.4,130,x,256); g.lineTo(x+w,256); g.quadraticCurveTo(x+w*1.4,130,x+w,0); g.fill(); }
      fishMouth(g,'#6a6450'); },
    fins:({X,top,bot})=>[
      fin([[X(0.04),7],[X(0),0],[X(0.04),-7]],[[X(0)-30,24],[X(0)-16,0],[X(0)-30,-24]],black),
      fin([[X(0.18),top(0.18)-3],[X(0.38),top(0.38)-3],[X(0.6),top(0.6)-2]],[[X(0)-20,72],[X(0.16),58],[X(0.62),top(0.62)+4]],black),
      fin([[X(0.18),-bot(0.18)+3],[X(0.38),-bot(0.38)+3],[X(0.6),-bot(0.6)+2]],[[X(0)-20,-70],[X(0.16),-56],[X(0.62),-bot(0.62)-4]],black)],
    more(inner,parts,{X,bot}){ for(const side of [-1,1]){ const t = tube([[X(0.66),side*3,-bot(0.66)+3],[X(0.46),side*9,-bot(0.5)-20],[X(0.22),side*13,-bot(0.4)-34]],0.9,'#d8c890'); inner.add(t); parts.push([t,X(0.5),0]); } }});
}
function tetra(name,speed){
  const L = 62, f = rays('#a8d8e4','#eefcff','#5a8a9a66');
  return fish({name,skin:'tetra',fine:0.5,len:L,speed,reach:22,tilt:0.8,metal:0.35,pale:f,...shape(L,7.5,10.5),
    eye:{u:0.86,z:2.5,r:3.6,iris:'#dfe8f0',rim:'#8aa0aa'},
    paint(g,b){ bands(g,[[0,'#15303a'],[0.3,'#3e6a78'],[0.6,'#b8ccd2'],[1,'#98aeb4']]);
      scales(g,b,{rx:28,ry:20,from:60,to:760,edge:'#1a3a4444',shine:'#ffffff77'});
      g.fillStyle = '#e8402ccc'; g.beginPath(); g.ellipse(250,150,260,30,0,0,7); g.fill(); glow(g,520,96,520,30,'#12d8ffff'); oval(g,'#3ae4ff',520,96,400,13);
      fishGill(g,b,790,'#3a6a7a'); fishMouth(g,'#3a5a66'); },
    fins:standard({tail:0.24,back:L*0.11,fork:0.02,notch:0.25},f,f)});
}

// ---- the water snake: scaly, and its body follows the path its head has taken ----
function snake(){
  const N = 80, R = 16, LEN = 300, group = new T.Group(), trail = [];
  const skin = painted('snake',1024,256,(g,w,h)=>{ bands(g,[[0,'#555c26'],[0.3,'#86904a'],[0.44,'#d8cc86'],[0.56,'#d8cc86'],[0.7,'#86904a'],[1,'#555c26']],w,h);
    for(let x=20,n=0;x<w;x+=52,n++) for(const y of [0,h]){ oval(g,'#232612',x,y,19,46); oval(g,'#232612',x+26,y?h-74:74,11,16); }
    g.strokeStyle = '#00000040'; g.lineWidth = 2; for(let x=0,n=0;x<w;x+=13,n++) for(let y=(n%2)*8;y<h;y+=16){ g.beginPath(); g.arc(x,y,9,-PI/2,PI/2); g.stroke(); }
    g.strokeStyle = '#8a7c3a88'; g.lineWidth = 3; for(let x=0;x<w;x+=14){ g.beginPath(); g.moveTo(x,h*0.43); g.lineTo(x,h*0.57); g.stroke(); } });
  const pos = new Float32Array((N+1)*(R+1)*3), uv = [], index = [];
  for(let i=0;i<=N;i++) for(let j=0;j<=R;j++) uv.push(i/N, j/R);
  for(let i=0;i<N;i++) for(let j=0;j<R;j++){ const a = i*(R+1)+j, b = a+R+1; index.push(a,b,a+1, b,b+1,a+1); }
  const g = new T.BufferGeometry(); g.setIndex(index); g.setAttribute('position',new T.BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const body = shadowed(new T.Mesh(g,mat(Object.assign({side:T.DoubleSide,roughness:0.6,clearcoat:0.2},skin)))); body.frustumCulled = false;
  const head = new T.Group(), skull = painted('snakehead',256,256,(c,w,h)=>{ bands(c,[[0,'#4c5222'],[0.3,'#7c8440'],[0.5,'#d8cc86'],[0.7,'#7c8440'],[1,'#4c5222']],w,h);
    c.strokeStyle = '#2a2e14aa'; c.lineWidth = 3; for(let x=60;x<w;x+=46) for(const y of [20,h-20]){ c.beginPath(); c.ellipse(x,y,26,18,0,0,7); c.stroke(); }
    c.fillStyle = '#23261299'; c.fillRect(0,54,w*0.7,16); c.fillRect(0,h-70,w*0.7,16); });
  solid(head,sweep([[-16,0,0],[2,0,1],[18,0,1],[31,0,0]],curve2([[0,10,9],[0.35,14,11],[0.65,13,9],[0.88,8,6],[1,2,2]]),mat(skull)));
  for(const side of [-1,1]) eye(head,13,side*10.5,7,4.6,side,'#e8c828','#3a4016').rotation.x = side*0.75;
  const tongue = new T.Group(); for(const s of [-1,1]) tongue.add(tube([[0,0,0],[9,0,0],[17,s*4,0]],0.9,'#e4334f')); tongue.position.set(30,0,-1); head.add(tongue);
  group.add(body,head);
  // Rounded bends keep the whole snake inside its ring without running a swim trail around it.
  const foldedPath = new T.CatmullRomCurve3([
    [-31,43],[-5,43],[33,43],[53,35],[45,19],[8,1],[-36,-17],
    [-54,-31],[-43,-43],[-10,-44],[26,-44],[56,-42]
  ].map(([x,y])=>new T.Vector3(x,y,0)));
  const foldedLine = foldedPath.getSpacedPoints(N);
  let t = 0, tick = 0, wasFolded = false, foldedScale = 0;
  return {name:'snake', obj:group, len:LEN, wide:30, speed:0.95, world:true, real:true,
    hit(x,y){ let best = 1e9; for(let i=0;i<trail.length;i+=3) best = Math.min(best,Math.hypot(trail[i].x-x,trail[i].y-y)); return best; },
    place(x,y,h,scale,dt,swim,z,roll=0,folded=false){
      if (folded !== wasFolded) {
        g.boundingSphere = null;
        trail.length = 0;
        wasFolded = folded;
      }
      if (folded && foldedScale === scale && g.boundingSphere) return;
      foldedScale = folded ? scale : 0;
      t += dt*(2+swim*7); water.value += dt/all;
      let line;
      if (folded) {
        line = foldedLine.map(p=>({x:p.x*scale,y:p.y*scale}));
      } else {
        const gap = LEN*scale/N;
        if(!trail.length) for(let i=0;i<=N;i++) trail.push({x:x-Math.cos(h)*gap*i, y:y-Math.sin(h)*gap*i});
        trail[0].x = x; trail[0].y = y;
        for(let i=1;i<=N;i++){ const a = trail[i-1], b = trail[i] || (trail[i] = {x:a.x,y:a.y}), dx = b.x-a.x, dy = b.y-a.y, d = Math.hypot(dx,dy)||1; b.x = a.x+dx/d*gap; b.y = a.y+dy/d*gap; }
        trail.length = N+1;
        line = trail.map((p,i)=>{ const q = trail[Math.max(0,i-1)], r = trail[Math.min(N,i+1)], d = Math.hypot(r.x-q.x,r.y-q.y)||1, w = Math.sin(t-i*0.19)*Math.min(1,i/17)*20*scale;
          return {x:p.x-(r.y-q.y)/d*w, y:p.y+(r.x-q.x)/d*w}; });
      }
      for(let i=0;i<=N;i++){ const p = line[i], q = line[Math.max(0,i-1)], r = line[Math.min(N,i+1)], d = Math.hypot(r.x-q.x,r.y-q.y)||1, nx = -(r.y-q.y)/d, ny = (r.x-q.x)/d, u = i/N;
        const radius = (u<0.06 ? 9 : u<0.45 ? 9+4*Math.min(1,(u-0.06)/0.2) : Math.max(0.6,13*(1-(u-0.45)/0.57)))*scale;
        for(let j=0;j<=R;j++){ const a = j/R*PI*2+roll, k = (i*(R+1)+j)*3; pos[k] = p.x+nx*Math.sin(a)*radius; pos[k+1] = p.y+ny*Math.sin(a)*radius; pos[k+2] = z+Math.cos(a)*radius; } }
      g.attributes.position.needsUpdate = true; if(folded || tick++%2===0) g.computeVertexNormals();
      if (folded) g.boundingSphere = new T.Sphere(new T.Vector3(),110*scale);
      head.position.set(line[0].x,line[0].y,z+1); head.rotation.z = Math.atan2(line[0].y-line[4].y,line[0].x-line[4].x); head.scale.setScalar(scale); head.rotation.order = 'ZXY'; head.rotation.x = roll;
      tongue.visible = !folded && Math.sin(t*0.9)>0.55;
    }};
}

// ---- turtle: a domed shell of plates, scaly flippers, a beaked head ----
const scaly = ()=>painted('scaly',512,256,(g,w,h)=>{ fill(g,'#94a058',w,h); 
  for(let x=0,n=0;x<w+30;x+=34,n++) for(let y=(n%2)*15;y<h+30;y+=30){ const mid = Math.abs(y-h/2)<40; if(mid) continue; oval(g,'#33491a',x,y,15,13); oval(g,'#4a6426',x-2,y-2,9,8); } });
function fill(g,colour,w,h){ g.fillStyle = colour; g.fillRect(0,0,w,h); }
function turtle(){
  const group = new T.Group();
  const shellSkin = painted('shell',512,512,(g)=>{ fill(g,'#2c4210',512,512);
    const plate = (x,y,rx,ry)=>{ const l = g.createRadialGradient(x-rx*0.2,y-ry*0.2,4,x,y,Math.max(rx,ry)); l.addColorStop(0,'#8a9436'); l.addColorStop(0.55,'#52701e'); l.addColorStop(1,'#304a10');
      g.fillStyle = l; g.strokeStyle = '#a8a860'; g.lineWidth = 5; g.beginPath(); for(let i=0;i<6;i++){ const a = i*PI/3; g.lineTo(x+Math.cos(a)*rx,y+Math.sin(a)*ry); } g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = '#2f481488'; g.lineWidth = 2; for(const k of [0.66,0.36]){ g.beginPath(); for(let i=0;i<6;i++){ const a = i*PI/3; g.lineTo(x+Math.cos(a)*rx*k,y+Math.sin(a)*ry*k); } g.closePath(); g.stroke(); } };
    for(let i=0;i<22;i++){ const a = i/22*PI*2; plate(256+Math.cos(a)*238,256+Math.sin(a)*238,42,40); }
    for(const x of [120,215,310,400]) for(const y of [145,367]) plate(x,y,62,78);
    for(const [x,rx] of [[80,50],[160,56],[258,60],[356,54],[430,44]]) plate(x,256,rx,60); });
  const shell = loft(124,{wide:curve([[0,4],[0.12,32],[0.35,50],[0.6,54],[0.82,44],[0.95,27],[1,8]]),
    top:curve([[0,3],[0.12,17],[0.35,30],[0.6,32],[0.82,24],[0.95,13],[1,4]]), bot:curve([[0,2],[0.2,8],[0.6,10],[1,3]])},mat(Object.assign({roughness:0.55,clearcoat:0.25},shellSkin,{bumpScale:1.4})));
  { const p = shell.geometry.attributes.position, uv = shell.geometry.attributes.uv; for(let i=0;i<p.count;i++) uv.setXY(i,p.getX(i)/124+0.5,p.getY(i)/110+0.5); }
  group.add(shell);
  const under = painted('plastron',512,512,(g)=>{ fill(g,'#d8cc86',512,512); g.strokeStyle = '#8a7c38'; g.lineWidth = 6;
    for(const x of [70,150,250,350,430]){ g.beginPath(); g.moveTo(x,0); g.quadraticCurveTo(x+24,256,x,512); g.stroke(); } g.beginPath(); g.moveTo(0,256); g.lineTo(512,256); g.stroke(); speckle(g,512,512,'#b0a05a66',260,6); });
  const belly = loft(116,{wide:curve([[0,4],[0.15,28],[0.45,45],[0.7,41],[0.9,24],[1,7]]), top:curve([[0,1],[1,1]]), bot:curve([[0,3],[0.2,11],[0.6,13],[1,4]])},mat(Object.assign({roughness:0.5},under)));
  { const p = belly.geometry.attributes.position, uv = belly.geometry.attributes.uv; for(let i=0;i<p.count;i++) uv.setXY(i,p.getX(i)/116+0.5,p.getY(i)/92+0.5); }
  solid(group,belly,0,0,-1.5);
  const skin = scaly(), hide = ()=>mat(Object.assign({roughness:0.45},skin));
  const head = new T.Group(); head.position.set(60,0,0); group.add(head);
  solid(head,sweep([[-8,0,0],[12,0,3],[28,0,7],[42,0,5]],curve2([[0,13,11],[0.3,10,9],[0.62,16,13],[0.85,13,11],[1,4,3]]),hide()));
  for(const side of [-1,1]) eye(head,31,side*13.5,10,5.2,side,'#8a5a18','#c4c98a').rotation.x = side*0.6;
  const flipper = (x,side,angle,len,w)=>{ const p = new T.Group(); p.position.set(x,side*38,-3); group.add(p);
    solid(p,sweep([[0,0,0],[len*0.4,side*len*0.04,1],[len*0.75,-side*len*0.02,0],[len,-side*len*0.14,-1]],curve2([[0,w*0.55,6],[0.35,w,5],[0.7,w*0.82,3.5],[1,1.5,1]]),hide()));
    p.rotation.z = side*angle; p.userData = {base:side*angle,side}; return p; };
  const legs = [flipper(34,1,0.85,66,17),flipper(34,-1,0.85,66,17),flipper(-40,1,2.35,34,14),flipper(-40,-1,2.35,34,14)];
  solid(group,sweep([[-58,0,0],[-70,0,-1],[-80,0,-2]],u=>[6*(1-u)+0.6,4*(1-u)+0.5],hide(),10,12));
  let t = 0;
  return {name:'turtle', obj:group, len:180, wide:70, tilt:0.4, speed:0.6, real:true, animate(dt,swim){
    t += dt*(1.6+swim*5); water.value += dt/all;
    legs.forEach((p,i)=>{ p.rotation.z = p.userData.base+p.userData.side*Math.sin(t+(i>1?PI:0))*(0.2+swim*0.35); p.rotation.x = Math.cos(t+(i>1?PI:0))*0.18*p.userData.side; });
    head.position.x = 60+Math.sin(t*0.5)*3; }};
}
// radius pairs [u, sideways, up] made into a smooth function
function curve2(k){ const a = curve(k.map(p=>[p[0],p[1]])), b = curve(k.map(p=>[p[0],p[2]])); return u=>[Math.max(0.3,a(u)),Math.max(0.3,b(u))]; }

// ---- seahorse: ringed golden body, curled tail; stays upright ----
function seahorse(){
  const group = new T.Group(), inner = new T.Group(); group.add(inner);
  const skin = painted('seahorse',512,256,(g,w,h)=>{ bands(g,[[0,'#d8860a'],[0.3,'#ffc22a'],[0.55,'#ffe27a'],[0.8,'#ffc22a'],[1,'#d8860a']],w,h);
    g.strokeStyle = '#a85a0499'; g.lineWidth = 4; for(let x=12;x<w;x+=17){ g.beginPath(); g.moveTo(x,0); g.quadraticCurveTo(x+7,h/2,x,h); g.stroke(); }
    for(let y=32;y<h;y+=64){ g.strokeStyle = '#b86a0666'; g.beginPath(); g.moveTo(0,y); g.lineTo(w,y); g.stroke(); for(let x=12;x<w;x+=34) oval(g,'#fff0a0',x+8,y,4,4); } });
  const gold = ()=>mat(Object.assign({roughness:0.35},skin));
  const spine = [[13,36,0],[1,45,0],[-9,30,0],[3,11,0],[7,-9,0],[-5,-30,0],[-5,-48,0],[8,-56,0],[16,-45,0],[8,-39,0],[5,-45,0]];
  const thick = curve([[0,9],[0.09,8],[0.29,14.5],[0.42,12],[0.55,7.5],[0.78,4.5],[1,1.2]]);
  solid(inner,sweep(spine,u=>{ const r = thick(u)*(1+0.07*Math.abs(Math.sin(u*95))); return [r,r*0.8]; },gold(),130,24));
  solid(inner,sweep([[2,44,0],[13,47,0],[21,40,0]],curve2([[0,8,8],[0.5,10.5,9],[1,6.5,6]]),gold(),24,20));
  solid(inner,sweep([[18,40,0],[29,36,0],[39,34,0]],curve2([[0,5,5],[0.75,3,3],[1,4,4]]),gold(),20,16));
  for(const [x,y,a] of [[2,56,0.3],[9,57,-0.1],[15,54,-0.5],[-9,44,0.9],[-13,33,1.3],[-10,21,1.1],[-3,2,1.4],[-5,-12,1.3]]){
    const c = shadowed(new T.Mesh(new T.ConeGeometry(2.6,9,10),mat({color:'#f2a012'}))); c.rotation.z = a; solid(inner,c,x,y,0); }
  const e = eye(inner,13,45,9,4.4,1,'#c84a10','#ffd860'); e.rotation.set(PI/2,0,0);
  const back = fin([[-6,12,0],[-7,2,0],[-4,-8,0]],[[-21,16,0],[-27,2,0],[-18,-12,0]],rays('#ffc22a','#fff0a8','#c87a0888'),0.85); inner.add(back);
  let t = 0;
  return {name:'seahorse', obj:group, len:110, wide:34, speed:0.5, upright:true, real:true, animate(dt,swim){
    t += dt*(2+swim*4); water.value += dt/all; back.rotation.y = Math.sin(t*4)*0.5; inner.position.y = Math.sin(t)*4; inner.rotation.z = Math.sin(t*0.6)*0.08; inner.rotation.y = Math.sin(t*0.4)*0.18; }};
}

// ---- frog: smooth spotted body, gold eyes, jointed legs with webbed feet ----
function frog(name){
  const group = new T.Group(), inner = new T.Group(); group.add(inner);
  const back = painted('frog',512,256,(g,w,h)=>{ bands(g,[[0,'#2a6a0c'],[0.22,'#3f8c16'],[0.38,'#64a022'],[0.5,'#e0d89a'],[0.62,'#64a022'],[0.78,'#3f8c16'],[1,'#2a6a0c']],w,h);
    for(let i=0;i<46;i++){ const x = rnd()*w*0.85, y = (rnd()*0.26-0.13)*h; for(const yy of [y,y+h]){ oval(g,'#1f4c0a',x,yy,13,9); oval(g,'#2e6a10',x,yy,7,5); } }
    speckle(g,w,h,'#2a5c0e55',300,3); for(const y of [h*0.17,h*0.83]){ g.strokeStyle = '#e2dc7a'; g.lineWidth = 7; g.beginPath(); g.moveTo(40,y); g.lineTo(w*0.8,y); g.stroke(); }
    g.strokeStyle = '#2a4a0a'; g.lineWidth = 4; for(const y of [h*0.3,h*0.7]){ g.beginPath(); g.moveTo(w*0.72,y); g.lineTo(w,y); g.stroke(); } });
  const skin = ()=>mat(Object.assign({roughness:0.5,clearcoat:0.3},back));
  const lo = [-36,-26,-18], hi = [40,26,28];
  const g3 = laid(blob('frogbody',[[-6,0,-1,27,19,13],[14,0,3,19,19,12],[18,11,11,9,8.5,9],[18,-11,11,9,8.5,9],[-24,0,-3,10,11,8]],7,1.3,lo,hi),lo,hi,1);
  const top = painted('frogtop',512,384,(g,w,h)=>{ fill(g,'#57a01e',w,h); glow(g,w/2,h/2,230,70,'#86bc2cff'); glow(g,w/2,0,400,110,'#2c6a0cff'); glow(g,w/2,h,400,110,'#2c6a0cff');
    speckle(g,w,h,'#2a5c0e55',420,3); for(let i=0;i<30;i++){ const x = rnd()*w*0.62, y = h/2+(rnd()-0.5)*h*0.66; oval(g,'#1f4c0a',x,y,13,9); oval(g,'#326e12',x,y,7,5); }
    for(const y of [h*0.33,h*0.67]){ g.strokeStyle = '#d8d478'; g.lineWidth = 7; g.beginPath(); g.moveTo(40,y); g.quadraticCurveTo(w*0.45,y+(y<h/2?-14:14),w*0.64,y); g.stroke(); } });
  solid(inner,shadowed(new T.Mesh(g3,mat({map:top.map,bumpMap:top.bumpMap,bumpScale:0.9,roughness:0.45,clearcoat:0.35}))));
  lump(inner,'#e4dc98',27,16,9,1,0,-7.5,{roughness:0.6,clearcoat:0.15});
  for(const side of [-1,1]){ eye(inner,20,side*17,14,6.8,side,'#d0581c','#3f8c16').rotation.x = side*0.5; lump(inner,'#173c06',1.3,1.3,1,31,side*4,10); }
  const limb = (x,side,angle,a,b,w)=>{ const hip = new T.Group(); hip.position.set(x,side*14,-2);
    solid(hip,sweep([[0,0,0],[a*0.5,side*2,3],[a,0,1]],curve2([[0,w*0.7,w*0.6],[0.4,w,w*0.75],[1,w*0.45,w*0.4]]),skin(),20,16));
    const knee = new T.Group(); knee.position.set(a,0,1); hip.add(knee);
    solid(knee,sweep([[0,0,0],[b*0.5,0,1],[b,0,-2]],curve2([[0,w*0.45,w*0.4],[0.35,w*0.55,w*0.45],[1,w*0.25,w*0.22]]),skin(),16,14));
    const foot = new T.Group(); foot.position.set(b,0,-2); knee.add(foot);
    const toes = [-0.62,-0.2,0.2,0.62].map(k=>[Math.cos(k)*b*0.85,Math.sin(k)*b*0.85,-1]);
    for(const t of toes){ foot.add(tube([[0,0,0],[t[0]*0.55,t[1]*0.55,0],t],w*0.14,'#4e9418')); lump(foot,'#8cb038',w*0.24,w*0.24,w*0.18,...t); }
    const web = new T.Shape(); web.moveTo(0,0); toes.forEach((t,i)=>{ if(i) web.quadraticCurveTo((t[0]+toes[i-1][0])*0.34,(t[1]+toes[i-1][1])*0.34,t[0],t[1]); else web.lineTo(t[0],t[1]); }); web.closePath();
    solid(foot,new T.Mesh(new T.ShapeGeometry(web,8),mat({color:'#5e9a22',side:T.DoubleSide,transparent:true,opacity:0.75})),0,0,-1);
    hip.rotation.z = side*angle; hip.userData = {side,angle,knee,foot}; inner.add(hip); return hip; };
  const hind = [1,-1].map(s=>limb(-19,s,1.95,25,22,8.5));
  [1,-1].forEach(s=>{ const f = limb(9,s,1.15,13,12,5); f.userData.knee.rotation.z = -s*0.55; });
  let t = rnd()*6;
  return {name, kind:'frog', obj:group, len:80, wide:36, tilt:0.8, speed:0.8, real:true, animate(dt,swim,s){
    t += dt*3; water.value += dt/all; const out = s && s.hop ? Math.sin(s.hop*PI) : Math.min(1,swim*1.4)*Math.abs(Math.sin(t*3));
    hind.forEach(p=>{ const u = p.userData; p.rotation.z = u.side*(u.angle+out*0.9); u.knee.rotation.z = -u.side*(2.3-out*2.1); u.foot.rotation.z = u.side*(1.5-out*1.2); });
    inner.scale.set(1,1+Math.sin(t)*0.015,1); }};
}

// ---- snail: a coiled striped shell, soft foot and eye stalks ----
function snail(name){
  const group = new T.Group(), inner = new T.Group(); group.add(inner); inner.scale.setScalar(1.15);
  const bandsOf = painted('shellsnail',1024,128,(g,w,h)=>{ fill(g,'#d8a860',w,h);
    for(let y=0;y<h;y+=32){ g.fillStyle = '#6a3410'; g.fillRect(0,y,w,11); g.fillStyle = '#a86a28'; g.fillRect(0,y+11,w,6); g.fillStyle = '#f4d8a0'; g.fillRect(0,y+22,w,5); }
    g.strokeStyle = '#4a240877'; g.lineWidth = 2; for(let x=0;x<w;x+=9){ g.beginPath(); g.moveTo(x,0); g.lineTo(x+5,h); g.stroke(); } });
  class Coil extends T.Curve{ getPoint(u,v=new T.Vector3()){ const a = -PI*0.55-u*PI*4.3, r = 20*Math.pow(1-u,1.15); return v.set(-9+Math.cos(a)*r, 0, 19+Math.sin(a)*r); } }
  solid(inner,sweep(new Coil(),u=>{ const r = 15.5*Math.pow(1-u,0.8)+1.6; return [r*0.82+u*5,r]; },mat(Object.assign({roughness:0.35,side:T.DoubleSide},bandsOf)),150,26));
  { const p = new Coil().getPoint(0); lump(inner,'#8a5420',12,12.4,15,p.x,0,p.z); }
  const soft = painted('snailskin',256,128,(g,w,h)=>{ fill(g,'#d8b078',w,h); speckle(g,w,h,'#a8804a99',260,3); speckle(g,w,h,'#f0d0a066',120,3); });
  const flesh = ()=>mat(Object.assign({roughness:0.3},soft));
  solid(inner,sweep([[-36,0,-2],[-10,0,-3],[18,0,-2],[30,0,3],[37,0,9]],curve2([[0,2,1.5],[0.3,10,4.5],[0.6,11,5.5],[0.82,8,7],[1,5,5]]),flesh(),44,20));
  const stalks = [-1,1].map(side=>{ const p = new T.Group(); p.position.set(35,side*3.5,11);
    solid(p,sweep([[0,0,0],[6,side*2,8],[11,side*3,17]],u=>[2.6-u*1.1,2.6-u*1.1],flesh(),14,10));
    lump(p,'#d8b078',3.6,3.6,3.6,11,side*3,18); eye(p,12,side*5,19,3,side,'#2a1808','#c89860');
    inner.add(p); solid(inner,sweep([[37,side*3,8],[43,side*6,7],[47,side*8,5]],u=>[1.5-u,1.5-u],flesh(),8,8)); return p; });
  let t = rnd()*6;
  return {name, kind:'snail', obj:group, len:100, wide:34, tilt:1.0, speed:0.22, real:true, animate(dt,swim){
    t += dt*(1.5+swim*4); water.value += dt/all; stalks.forEach((p,i)=>{ p.rotation.y = Math.sin(t*0.8+i*2)*0.16; }); inner.scale.x = 1.15*(1+Math.sin(t*2)*0.035); }};
}

// ---- starfish: one soft rounded body, grainy, with pale knobs; the arms curl ----
function starfish(name,colour,deep,pale){
  const group = new T.Group(), NR = 14, NA = 150, RMAX = 57;
  const reach = a=>16+(RMAX-16)*Math.pow((Math.cos(5*a)+1)/2,2.6);
  const skin = painted(name,512,512,(g)=>{ const l = g.createRadialGradient(256,256,20,256,256,256); l.addColorStop(0,colour); l.addColorStop(1,deep); g.fillStyle = l; g.fillRect(0,0,512,512);
    speckle(g,512,512,deep+'aa',1400,4); speckle(g,512,512,pale+'99',900,3);
    for(let i=0;i<5;i++){ const a = i*PI*2/5; for(let r=20;r<240;r+=17) oval(g,pale,256+Math.cos(a)*r,256+Math.sin(a)*r,7-r/48,7-r/48); } });
  const pos = [], uv = [], index = [], rest = [];
  for(let i=0;i<=NR;i++){ const r = i/NR; for(let j=0;j<=NA;j++){ const a = j/NA*PI*2, d = r*reach(a), x = Math.cos(a)*d, y = Math.sin(a)*d, z = 14*Math.sqrt(Math.max(0,1-r*r))*(1-0.55*d/RMAX);
      pos.push(x,y,z); rest.push(d,a); uv.push(0.5+x/(2*RMAX),0.5+y/(2*RMAX)); } }
  for(let i=0;i<NR;i++) for(let j=0;j<NA;j++){ const a = i*(NA+1)+j, b = a+NA+1; index.push(a,b,a+1, b,b+1,a+1); }
  const g = new T.BufferGeometry(); g.setIndex(index); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.computeVertexNormals();
  const body = shadowed(new T.Mesh(g,mat(Object.assign({roughness:0.6,clearcoat:0.3},skin,{bumpScale:2.5})))); body.frustumCulled = false; group.add(body);
  const feet = painted(name+'under',256,256,(g)=>{ fill(g,pale,256,256); speckle(g,256,256,deep+'55',300,3); g.strokeStyle = deep; g.lineWidth = 7; g.lineCap = 'round';
    for(let i=0;i<5;i++){ const a = i*PI*2/5; g.beginPath(); g.moveTo(128,128); g.lineTo(128+Math.cos(a)*112,128-Math.sin(a)*112); g.stroke(); for(let r=26;r<112;r+=13) for(const s of [-1,1]) oval(g,'#fff6dc',128+Math.cos(a)*r-s*Math.sin(a)*8,128-Math.sin(a)*r-s*Math.cos(a)*8,3,3); }
    oval(g,deep,128,128,12,12); });
  group.add(new T.Mesh(g,mat({map:feet.map,side:T.BackSide,roughness:0.7})));
  const knobs = []; for(let i=0;i<5;i++) for(const [d,side] of [[14,0],[24,0],[34,0],[43,0],[51,0],[20,1],[20,-1],[31,1],[31,-1]]){
    const a = i*PI*2/5+side*3.6/d, s = Math.max(0.9,2.1-d/36); knobs.push([lump(group,pale,s,s,s*0.8,0,0,0,{roughness:0.5}),d,a]); }
  let t = rnd()*6;
  const bend = (d,a,curl)=>{ const arm = Math.round(a/(PI*2/5)); return a+Math.sin(t+((arm%5+5)%5)*1.3)*curl*Math.pow(d/RMAX,2); };
  return {name, kind:'star', obj:group, len:110, wide:52, tilt:0, speed:0.18, real:true, animate(dt,swim){
    t += dt*(1.2+swim*5); water.value += dt/all; const curl = 0.1+swim*0.22, p = g.attributes.position.array;
    for(let i=0,k=0;i<p.length;i+=3,k+=2){ const d = rest[k], a = bend(d,rest[k+1],curl); p[i] = Math.cos(a)*d; p[i+1] = Math.sin(a)*d; }
    g.attributes.position.needsUpdate = true;
    for(const [m,d,a0] of knobs){ const a = bend(d,a0,curl); m.position.set(Math.cos(a)*d,Math.sin(a)*d,14*Math.sqrt(1-Math.pow(d/(reach(a0)+3),2))*(1-0.55*d/RMAX)+0.6); } }};
}

// Tail outlines are in units of each model's own tail length and height.
const tankTails = {
  fan:[[0.66,1],[0.95,0.58],[1,0],[0.95,-0.58],[0.67,-1]],
  fork:[[1,1],[0.73,0.50],[0.36,0],[0.73,-0.50],[1,-1]],
  round:[[0.44,0.81],[0.85,0.61],[1,0],[0.85,-0.61],[0.44,-0.81]],
  delta:[[0.88,1],[0.99,0.49],[1,0],[0.99,-0.49],[0.88,-1]],
  sword:[[0.57,0.73],[0.69,0.27],[0.61,-0.22],[1.38,-1],[0.78,-0.87],[0.48,-0.73]],
  veil:[[0.37,0.67],[0.89,0.43],[1.04,-0.12],[0.98,-0.69],[0.62,-1.08]],
  lyre:[[1.18,1],[0.66,0.45],[0.40,0],[0.66,-0.45],[1.18,-1]],
  fantail:[[0.65,0.92],[1.13,0.94],[1.29,0.67],[1.20,0.38],[0.91,0.12],[1.19,-0.21],[1.30,-0.53],[1.12,-0.82],[0.71,-0.91]],
  paddle:[[0.49,0.59],[0.94,0.78],[1,0.31],[1,-0.31],[0.94,-0.78],[0.49,-0.59]],
  crescent:[[1.14,1],[0.90,0.61],[0.67,0],[0.90,-0.61],[1.14,-1]],
  spear:[[0.50,0.66],[1.04,0.16],[1.11,0],[1.04,-0.16],[0.50,-0.66]],
};
const tankFish = [
  {name:'blue-guppy', len:102, depth:0.132, dorsal:0.16, tail:'fan', span:0.57, thickness:0.132, belly:1.55,
    colors:['#145c70','#209dba','#f0dab0','#ff9b35'],tailColour:'#e97424',tailSpots:true,pattern:'scales'},
  {name:'neon-tetra', len:89, depth:0.08, dorsal:0.07, tail:'fork', span:0.28, colors:['#30324f','#d94354','#f2daca','#afecff'], pattern:'neon'},
  {name:'harlequin-rasbora', len:109, depth:0.18, dorsal:0.12, tail:'fork', span:0.31, colors:['#923f38','#ec8067','#ffd3aa','#ffdcbf'], pattern:'wedge'},
  {name:'green-swordtail', len:119, depth:0.11, dorsal:0.14, tail:'sword', span:0.42, colors:['#477651','#64bf72','#ecf39e','#c4e34d'], pattern:'lateral'},
  {name:'pearl-gourami', len:109, depth:0.20, dorsal:0.15, tail:'round', span:0.30, colors:['#626f86','#b7aace','#fcd6a5','#b998ca'], pattern:'pearls', threads:true},
  {name:'flame-betta', len:111, depth:0.11, dorsal:0.19, tail:'veil', span:0.66, colors:['#40328d','#5375df','#c5a8ff','#ff694e'], pattern:'scales', anal:0.31},
  {name:'marble-angelfish', len:90, depth:0.24, dorsal:0.36, tail:'delta', span:0.34, colors:['#718095','#e3e7db','#fffce7','#aacbe0'], pattern:'bars', threads:true, anal:0.33},
  {name:'fantail-goldfish',len:106,depth:0.30,dorsal:0.22,tail:'fantail',span:0.58,spread:0.44,profile:'egg',thickness:0.215,belly:1.30,
    colors:['#ad4d13','#f38720','#fff0d4','#ffe0ac'],tailColour:'#e67c34',pattern:'scales',eye:0.053},
  {name:'clownfish',len:107,depth:0.19,dorsal:0.19,tail:'paddle',span:0.24,profile:'blunt',colors:['#bd471a','#f27915','#ffd59d','#ff8730'],pattern:'clown'},
  {name:'turquoise-discus',len:88,depth:0.39,dorsal:0.15,anal:0.14,tail:'round',span:0.22,profile:'disc',colors:['#1e8893','#63cdd1','#d1efde','#f0a371'],pattern:'vermiculated',eye:0.043},
  {name:'blue-tang',len:122,depth:0.22,dorsal:0.14,anal:0.15,tail:'delta',span:0.22,spread:0.27,profile:'blade',colors:['#254388','#427ae4','#92c8ff','#e9d842'],tailColour:'#f9e052',pattern:'tang'},
  {name:'spotted-puffer',len:85,depth:0.27,dorsal:0.09,anal:0.05,tail:'spear',span:0.22,profile:'puffer',thickness:0.23,colors:['#857a63','#e6d6b0','#fff8e8','#cfbd91'],pattern:'puffer',eye:0.061,pectoral:0.15},
  {name:'royal-gramma',len:84,depth:0.12,dorsal:0.15,tail:'round',span:0.32,profile:'blade',colors:['#452a78','#8a51c3','#e2b3f9','#e4bc26'],tailColour:'#f1cd31',pattern:'two-tone'},
  {name:'tiger-barb',len:89,depth:0.245,dorsal:0.20,tail:'fork',span:0.35,profile:'egg',thickness:0.179,belly:1.28,
    colors:['#716352','#bdab92','#f5e5c7','#f07a49'],tailColour:'#e36b48',pattern:'tiger'},
  {name:'sailfin-pleco',len:122,depth:0.15,dorsal:0.39,anal:0.07,tail:'fork',span:0.32,profile:'bottom',thickness:0.14,colors:['#4c3528','#8b704f','#c3a583','#847453'],pattern:'armor',pectoral:0.23},
  {name:'flowerhorn',len:119,depth:0.25,dorsal:0.24,anal:0.17,tail:'round',span:0.26,profile:'hump',thickness:0.14,colors:['#843838','#be5850','#e8a69b','#8ba0aa'],pattern:'flowerhorn'},
];

const tankProfiles = {
  egg:[[0,0.24],[0.18,0.58],[0.49,1],[0.71,0.96],[0.88,0.73],[1,0.21]],
  disc:[[0,0.15],[0.16,0.63],[0.40,0.99],[0.63,1],[0.83,0.76],[1,0.13]],
  blunt:[[0,0.20],[0.20,0.58],[0.51,0.95],[0.73,1],[0.94,0.62],[1,0.31]],
  blade:[[0,0.15],[0.21,0.58],[0.48,1],[0.72,0.95],[0.89,0.54],[1,0.13]],
  snout:[[0,0.18],[0.24,0.78],[0.45,1],[0.64,0.94],[0.79,0.55],[0.9,0.16],[1,0.12]],
  puffer:[[0,0.13],[0.28,0.53],[0.59,1],[0.76,0.99],[0.92,0.67],[1,0.21]],
  needle:[[0,0.39],[0.23,0.71],[0.51,1],[0.72,0.75],[0.81,0.27],[1,0.19]],
  bottom:[[0,0.22],[0.25,0.48],[0.54,0.83],[0.74,1],[0.91,0.62],[1,0.15]],
  hump:[[0,0.16],[0.2,0.46],[0.5,0.76],[0.72,1],[0.86,1.28],[0.96,0.78],[1,0.18]],
};

// Fuller below the ribs, with the original taper into the tail and snout.
const roundedBelly = [[0,0.22],[0.15,0.37],[0.36,0.73],[0.58,1],[0.73,0.96],[0.88,0.64],[1,0.11]];
const bellyFullness = curve([[0,0],[0.26,0.11],[0.56,0.30],[0.75,0.23],[1,0]]);

function aquariumMarkings(g,pattern,belly){
  const bars = (at,colour,width,lean=0)=>{
    g.beginPath(); g.strokeStyle = colour; g.lineWidth = width;
    for(const x of at){ g.moveTo(x,0); g.quadraticCurveTo(x+lean,106,x-lean*0.30,SH); }
    g.stroke();
  };
  if(pattern==='clown'){
    bars([130,516,806],'#291e20',126,-36);
    bars([130,516,806],'#fff5e2',86,-36);
  }else if(pattern==='copperband'){
    bars([180,362,570,797],'#9b5937',85,4);
    bars([180,362,570,797],'#f1a64e',58,4);
    oval(g,'#322b25',176,36,36,26);
  }else if(pattern==='tiger' || pattern==='banner' || pattern==='cardinal'){
    const width = {tiger:92,banner:160,cardinal:42}[pattern];
    const stripes = pattern==='banner' ? [310,706] : pattern==='tiger' ? [218,506,817] : [125,405,658,858];
    bars(stripes,'#24262d',width,pattern==='banner'?82:17);
    if(pattern==='cardinal') for(let i=0;i<40;i++) oval(g,'#ffffe8',rnd()*900,rnd()*SH,3+rnd()*5,3+rnd()*4);
  }else if(pattern==='puffer' || pattern==='halo-spots' || pattern==='flowerhorn'){
    const shade = {puffer:'#262929','halo-spots':'#6cb6c8',flowerhorn:'#9de4d8'}[pattern];
    if(pattern==='flowerhorn') bars([142,308,498,651],'#374040',50,17);
    for(let i=0;i<108;i++) oval(g,shade,40+rnd()*902,rnd()*232,3+rnd()*16,4+rnd()*10);
  }else if(pattern==='calico' || pattern==='calico-koi'){
    const patches = [[130,45,77,69],[354,182,128,74],[594,32,97,95],[812,80,94,106],[932,168,88,66]];
    patches.forEach(([x,y,w,h],i)=>oval(g,pattern==='calico-koi'&&i===2?'#2d2728':'#ee5920',x,y,w,h));
  }else if(pattern==='tang'){
    g.lineWidth=62; g.strokeStyle='#1a2849'; g.beginPath(); g.moveTo(23,87);
    g.bezierCurveTo(260,28,690,35,760,99); g.bezierCurveTo(579,181,172,172,23,87); g.stroke();
  }else if(pattern==='two-tone'){
    const fade=g.createLinearGradient(285,0,638,0);
    fade.addColorStop(0,'#efc942'); fade.addColorStop(1,'#efc94200');
    g.fillStyle=fade; g.fillRect(0,0,638,SH);
  }else if(pattern==='reef-stripes' || pattern==='vermiculated' || pattern==='armor'){
    g.strokeStyle = { 'reef-stripes':'#f8b358',vermiculated:'#b7503e',armor:belly }[pattern];
    g.lineWidth = pattern==='reef-stripes'?11:8;
    for(let y=12;y<SH;y+=pattern==='reef-stripes'?22:30){
      g.beginPath();
      for(let x=21;x<985;x+=11){
        const wave = pattern==='reef-stripes' ? Math.sin(x*0.005)*19 : Math.sin(x*0.022+y)*11;
        if(x===21) g.moveTo(x,y+wave); else g.lineTo(x,y+wave);
      }
      g.stroke();
    }
  }
}
function aquariumFish(spec){
  const {name,len,depth,dorsal,tail,span,colors,pattern,threads,barbel,profile,thickness,pennant,doubling,pectoral,tailColour,eyeAt=0.86,eye:sizeEye=0.039,anal=0.10} = spec;
  const [back,body,belly,tip] = colors;
  const spotted = pattern==='spots' || pattern==='pearls';
  const ink = pattern==='pearls' ? '#f8efce' : '#272825';
  const finSkin = rays(body,tip,back+'aa',{dots:spotted?ink:undefined,dotSize:pattern==='spots'?1.45:0.85});
  const tailSkin = tailColour ? rays(tailColour,tip,back+'88',{dots:spotted || spec.tailSpots ? ink : undefined}) : finSkin;
  const baseWidth = thickness ?? Math.min(0.162,0.077+depth*0.36);
  const height = len*depth, form = shape(len,len*baseWidth,height);
  if(profile) form.top = tankProfiles[profile].map(([u,h])=>[u,h*height]);
  const bellyProfile = profile==='needle' || profile==='bottom' ? tankProfiles[profile] : roundedBelly;
  const lowerDepth = spec.belly ?? (profile==='bottom'?0.61:profile==='needle'?1.22:depth<0.14?1.39:1.10);
  form.bot = bellyProfile.map(([u,h])=>[u,h*height*lowerDepth]);
  form.bellyWidth = bellyFullness;
  return fish({
    name,len,skin:name,reach:len*Math.max(0.27,dorsal*0.76),tilt:1.39,speed:threads?0.92:1.16,aquarium:true,
    metal:0.12,pearlescent:true,barbel,pectoral,mouth:[body,belly],pale:rays(body,belly,back+'77'),fine:0.75,
    ...form,
    eye:{u:eyeAt,z:len*Math.min(depth*0.36,0.066),r:len*sizeEye,iris:'#bb8b4b',rim:back},
    paint(g,b){
      bands(g,[[0,back],[0.39,body],[0.60,body],[0.89,belly],[1,belly]]);
      glow(g,460,105,390,65,belly+'88');
      if(spotted) for(let i=0;i<42;i++) oval(g,ink,80+rnd()*680,24+rnd()*200,5+rnd()*14,4+rnd()*11);
      if(pattern==='wedge'){
        g.fillStyle = '#242238'; g.beginPath(); g.moveTo(105,110); g.lineTo(625,50); g.lineTo(520,216); g.closePath(); g.fill();
      }
      if(pattern==='bars') for(let x=160;x<790;x+=156){
        g.fillStyle = '#373c4abb'; g.beginPath(); g.moveTo(x-25,0); g.lineTo(x+40,0);
        g.lineTo(x+85,SH); g.lineTo(x+27,SH); g.closePath(); g.fill();
      }
      if(pattern==='zebra' || pattern==='lateral' || pattern==='neon'){
        const rows = pattern==='zebra' ? [43,90,136,180] : [98];
        for(const y of rows){
          g.strokeStyle = pattern==='neon'?'#22e7ff':back;
          g.lineWidth = pattern==='neon'?24:15;
          g.beginPath(); g.moveTo(48,y+8);g.quadraticCurveTo(420,y-20,809,y+4);g.stroke();
        }
      }
      aquariumMarkings(g,pattern,belly);
      scales(g,b,{rx:pattern==='large-scales'?45:23,ry:pattern==='large-scales'?33:16,from:48,to:765,edge:back+'75',shine:belly+'a0'});
      fishGill(g,b,790,back); fishMouth(g,back);
    },
    fins({X,top,bot}){
      const a = X(0), reach = len*span, spread = len*(spec.spread ?? (tail==='fan'||tail==='delta'||tail==='veil'?0.43:0.26));
      const tailFin = fin(
        [[a+7,top(0.05)*0.64],[a,0],[a+7,-bot(0.05)*0.64]],
        tankTails[tail].map(([back,height])=>[a-back*reach,height*spread]),tailSkin,0.96,true);
      const h = len*dorsal, bellyHeight = len*anal;
      const dorsalEdge = pennant ? [[X(-0.38),top(0.4)+h*1.09],[X(0.35),top(0.4)+h*0.82],[X(0.64),top(0.64)+h*0.15]]
        : [[X(0.07),top(0.2)+h*0.45],[X(dorsal>0.26?0.47:0.33),top(0.4)+h],[X(0.64),top(0.64)+h*0.22]];
      const dorsalFin = fin([[X(0.20),top(0.2)-1],[X(0.4),top(0.4)-1],[X(0.64),top(0.64)-1]],dorsalEdge,finSkin,0.94,true);
      const lower = fin([[X(0.19),-bot(0.19)+1],[X(0.36),-bot(0.36)+1],[X(0.56),-bot(0.56)+1]],
        [[X(0.08),-bot(0.19)-bellyHeight*0.55],[X(0.29),-bot(0.36)-bellyHeight],[X(0.56),-bot(0.56)-bellyHeight*0.22]],finSkin,0.93,true);
      const fins = [tailFin,dorsalFin,lower];
      if(doubling) fins.push(fin([[X(0.55),top(0.55)],[X(0.66),top(0.66)],[X(0.78),top(0.78)]],
        [[X(0.52),top(0.55)+5],[X(0.59),top(0.66)+h*1.04],[X(0.78),top(0.78)+4]],finSkin,0.94,true));
      return fins;
    },
    more:threads ? (inner,parts,{X,bot})=>{
      for(const side of [-1,1]){
        const from = X(0.60), z = -bot(0.60);
        const feeler = tube([[from,side*4,z],[from-len*0.17,side*5,z-len*0.21],
          [from-len*0.36,side*7,z-len*0.56]],0.95,belly);
        inner.add(feeler); parts.push([feeler,from,side*4]);
      }
    } : undefined,
  });
}

let fineSkinImage, naturalColourImage;
function stampSkinRelief(bump,type){
  const source = window.SaNaSwimmerSkin;
  if(!source) return;
  if(!fineSkinImage){
    fineSkinImage = new Image();
    fineSkinImage.src = source;
  }
  const apply=()=>{
    const image = bump.image, brush = image.getContext('2d'), swatch = fineSkinImage;
    const half = swatch.width/2, sx = (type==='scales' ? half : 0)+half*.045;
    // The generated plate supplies relief. Existing markings still supply the species' colour.
    brush.save();
    brush.globalCompositeOperation='soft-light';
    brush.globalAlpha=type==='scales'?.66:type==='smooth'?.23:.53;
    brush.drawImage(swatch,sx,swatch.height*.08,half*.91,swatch.height*.84,0,0,image.width,image.height);
    brush.restore();
    bump.needsUpdate=true;
    bump.userData.age4Relief=type;
  };
  if(fineSkinImage.complete && fineSkinImage.naturalWidth) apply();
  else fineSkinImage.addEventListener('load',apply,{once:true});
}

function stampSkinDetail({map,bumpMap},panel){
  const source=window.SaNaSwimmerColour;
  if(!source) return;
  if(!naturalColourImage){
    naturalColourImage=new Image();
    naturalColourImage.src=source;
  }
  const apply=()=>{
    const image=map.image, brush=image.getContext('2d'), swatch=naturalColourImage;
    const w=swatch.width/4, h=swatch.height/3;
    const [layer,detail]=canvas(image.width,image.height/2);
    // Transfer the highlights and scale shadows without laying the atlas's
    // grey colour over the painted skin.
    detail.filter='grayscale(1)';
    detail.drawImage(swatch,w*(panel%4+.045),h*(Math.floor(panel/4)+.065),w*.91,h*.87,0,0,layer.width,layer.height);
    detail.filter='none';
    detail.globalCompositeOperation='destination-in';
    const fade=detail.createLinearGradient(0,0,layer.width,0);
    for(const [x,a] of [[0,0],[.15,.84],[.40,1],[.66,.86],[.84,.25],[.96,0]]){
      fade.addColorStop(x,'rgba(255,255,255,'+a+')');
    }
    detail.fillStyle=fade;
    detail.fillRect(0,0,layer.width,layer.height);
    const flank=detail.createLinearGradient(0,0,0,layer.height);
    flank.addColorStop(0,'#ffffff25');
    flank.addColorStop(.28,'#ffffffd0');
    flank.addColorStop(.56,'#ffffffff');
    flank.addColorStop(1,'#ffffff30');
    detail.fillStyle=flank;
    detail.fillRect(0,0,layer.width,layer.height);
    brush.save();
    brush.globalCompositeOperation='soft-light';
    brush.globalAlpha=panel===2?.42:.82;
    brush.drawImage(layer,0,0);
    brush.translate(0,image.height);
    brush.scale(1,-1);
    brush.drawImage(layer,0,0);
    brush.restore();
    map.needsUpdate=true;
    map.userData.age4ColourPanel=panel;
    // The grooves in the coloured image drive relief in the same locations.
    const relief=bumpMap.image.getContext('2d');
    relief.save();
    relief.globalCompositeOperation='soft-light';
    relief.globalAlpha=.66;
    relief.filter='grayscale(1) contrast(.82)';
    relief.drawImage(layer,0,0);
    relief.translate(0,image.height);
    relief.scale(1,-1);
    relief.drawImage(layer,0,0);
    relief.restore();
    bumpMap.needsUpdate=true;
  };
  if(naturalColourImage.complete && naturalColourImage.naturalWidth) apply();
  else naturalColourImage.addEventListener('load',apply,{once:true});
}

function sharkGill(g,b,x,y){
  for(const [brush,color,width] of [[g,'#254a657c',4],[b,'#525252',7]]){
    brush.strokeStyle=color; brush.lineWidth=width; brush.lineCap='round';
    brush.beginPath(); brush.moveTo(x+18,y); brush.bezierCurveTo(x-25,y+27,x-19,y+70,x+9,y+96); brush.stroke();
  }
  g.strokeStyle='#e3f4fc56';g.lineWidth=2;
  g.beginPath();g.moveTo(x+11,y+20);g.quadraticCurveTo(x-15,y+57,x+14,y+88);g.stroke();
}

function finMembraneSkin(back,middle,belly,marine){
  const [image,g]=canvas(256,256);
  const edge=new T.Color(back).lerp(new T.Color(belly),.39).getHexString();
  const ray=new T.Color(middle).lerp(new T.Color(belly),.56).getHexString();
  const gradient=g.createLinearGradient(0,256,0,0);
  gradient.addColorStop(0,middle);
  gradient.addColorStop(.52,back+'e0');
  gradient.addColorStop(1,'#'+edge+(marine?'b6':'88'));
  g.fillStyle=gradient;
  g.fillRect(0,0,256,256);
  g.globalCompositeOperation='source-atop';
  for(let i=0;i<=26;i++){
    const x=i*256/26, root=128+(x-128)*.72;
    g.strokeStyle='#'+ray+(marine?'62':'a0'); g.lineWidth=i%4===0?2:1.15;
    g.beginPath(); g.moveTo(root,256); g.quadraticCurveTo(x-3,136,x,0); g.stroke();
  }
  return tex(image,true);
}
function age4FinSkin(back,middle,marine){
  const [image,g] = canvas(256,256);
  const shade = g.createLinearGradient(0,0,0,256);
  shade.addColorStop(0,back); shade.addColorStop(.38,middle); shade.addColorStop(1,back);
  g.fillStyle=shade; g.fillRect(0,0,256,256);
  if(!marine){
    g.strokeStyle='#e2f5fa1d'; g.lineWidth=1.6;
    for(let i=0;i<=24;i++){
      const x=i*256/24;
      g.beginPath(); g.moveTo(x,256); g.quadraticCurveTo(x-3,136,x+11,0); g.stroke();
    }
  }
  return tex(image,true);
}

// Each Age 4 swimmer has its own skin and fin colours.
const wideWater = [
  {name:'baby-great-white-shark',motion:{cruise:1.17,wave:0.92,beats:3.8,finBeat:0.82},len:233,width:.150,height:.155,crest:.255,tail:'fork',jaw:.27,head:'shark',colours:['#184199','#2789f5','#9be8ff','#7defff'],teeth:8},
  {name:'baby-hammerhead-shark',motion:{cruise:1.08,wave:0.71,beats:4.2,finBeat:0.92},len:220,width:.120,height:.135,crest:.230,tail:'fork',jaw:.22,head:'hammer',colours:['#602098','#a74bec','#e4adfc','#f996fb'],teeth:6},
  {name:'baby-orca',motion:{cruise:1.16,wave:0.85,beats:3.2,finBeat:0.66},len:250,width:.162,height:.178,crest:.258,tail:'fluke',jaw:.25,head:'orca',colours:['#89125f','#df399a','#fff1d2','#ff7fc8'],teeth:6},
  {name:'baby-sperm-whale',motion:{cruise:0.77,wave:0.68,beats:2.4,finBeat:0.6},len:254,width:.158,height:.169,crest:.062,tail:'fluke',jaw:.34,head:'whale',colours:['#a22f43','#f2705b','#ffc795','#ffc267'],teeth:6},
  {name:'red-bellied-piranha',motion:{cruise:1.1,wave:0.64,beats:6.1,finBeat:1.08},len:173,width:.139,height:.218,crest:.128,tail:'round',jaw:.29,head:'short',colours:['#0b586c','#129daf','#ff6539','#81d8cc'],finColours:['#b93a27','#fb722f'],mark:'speckled',teeth:7},
  {name:'alligator-gar',motion:{cruise:0.81,wave:0.58,beats:3.1,finBeat:0.76},len:251,width:.079,height:.076,crest:.064,tail:'round',jaw:.34,head:'gar',colours:['#486715','#b5d635','#f4ed91','#f2ff91'],mark:'spots',teeth:9},
  {name:'barracuda',motion:{cruise:1.26,wave:0.55,beats:5.2,finBeat:0.92},len:227,width:.077,height:.094,crest:.136,tail:'fork',jaw:.24,head:'slender',colours:['#00695d','#19cdb6','#aefadb','#60ffe8'],mark:'chevrons',teeth:8},
  {name:'moray-eel',motion:{cruise:0.88,wave:1.78,beats:4.8,finBeat:0.64},len:270,width:.074,height:.090,crest:.044,tail:'ribbon',jaw:.26,head:'eel',colours:['#883714','#f48125','#ffcf6a','#ffa448'],mark:'spots',teeth:7},
  {name:'snakehead',motion:{cruise:0.96,wave:1.04,beats:4.1,finBeat:0.97},len:218,width:.119,height:.108,crest:.055,tail:'round',jaw:.26,head:'snake',colours:['#0d683d','#3cc36b','#d9e871','#9cf891'],mark:'spots',teeth:5},
  {name:'goliath-tigerfish',motion:{cruise:1.18,wave:0.83,beats:5.5,finBeat:0.92},len:204,width:.115,height:.152,crest:.151,tail:'fork',jaw:.31,head:'short',colours:['#9d5612','#fec32d','#fff1a8','#fff081'],mark:'lines',teeth:7},
  {name:'flowerhorn-cichlid'},
  {name:'silver-arowana',motion:{cruise:0.98,wave:0.83,beats:3.3,finBeat:1.12},len:229,width:.093,height:.125,crest:.064,tail:'round',jaw:.24,head:'slender',colours:['#9c1420','#f33f2a','#ffbd5b','#ff7740'],mark:'scales',teeth:5},
];

// Smooth concentric rows for the outside of the chin and the inside of the mouth.
// Positive faces look out of the mouth floor. The palate and chin face the other way.
function mouthSurface(rim,centre,material,up,edgeColour,insideColour){
  const sides = 48, rings = 10, vertices = [centre.x,centre.y,centre.z], colors = [], indices = [];
  const edge = new T.Color(edgeColour), inside = new T.Color(insideColour), colour = new T.Color();
  colors.push(inside.r,inside.g,inside.b);
  for(let row=1;row<=rings;row++){
    const t = row/rings;
    for(let i=0;i<sides;i++){
      const point = rim(2*PI*i/sides);
      vertices.push(centre.x+(point.x-centre.x)*t,point.y*t,point.z+(centre.z-point.z)*Math.sqrt(1-t*t));
      colour.copy(inside).lerp(edge,t*.73+.27*Math.max(0,Math.cos(2*PI*i/sides)));
      colors.push(colour.r,colour.g,colour.b);
      const n = 1+(row-1)*sides+i, next = 1+(row-1)*sides+(i+1)%sides;
      if(row===1) indices.push(0,n,next);
      else indices.push(n-sides,n,next,n-sides,next,next-sides);
    }
  }
  if(!up) for(let i=0;i<indices.length;i+=3) [indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];
  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  return shadowed(new T.Mesh(geometry,material));
}

function shapedTooth(){
  const profile = [[0,.42],[.12,.50],[.30,.42],[.52,.31],[.73,.20],[.91,.083],[1,.008]];
  const sides = 10, positions=[], index=[];
  for(const [t,r] of profile){
    for(let i=0;i<sides;i++){
      const a = i/sides*2*PI;
      positions.push(r*Math.cos(a),r*Math.sin(a)*.58+t*t*.27,t);
    }
  }
  for(let i=0;i<profile.length-1;i++) for(let j=0;j<sides;j++){
    const a=i*sides+j,b=i*sides+(j+1)%sides;
    index.push(a,b,a+sides,b,b+sides,a+sides);
  }
  const geometry = new T.BufferGeometry();
  geometry.setIndex(index);
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.computeVertexNormals();
  return geometry;
}
const age4Tooth = shapedTooth();
const enamel = new T.MeshPhysicalMaterial({color:'#fff1d8',roughness:.27,clearcoat:.32,envMap:env(),envMapIntensity:.30});
const gums = new T.MeshPhysicalMaterial({color:'#ac6669',roughness:.39,clearcoat:.38,envMap:env(),envMapIntensity:.22});
const softTissue = new T.MeshPhysicalMaterial({vertexColors:true,roughness:.49,clearcoat:.27,envMap:env(),envMapIntensity:.16});
const chinCoat = mat({vertexColors:true,roughness:.53,metalness:0,clearcoat:.21,envMapIntensity:.19,underwater:true,caustics:.93});

const mouthLine = spec => -spec.len*(spec.head==='shark' ? .056 : .039);
function wideJaw(parent,spec,wide){
  const {len:L,head,jaw:reach,teeth,colours:[,middle,belly]} = spec;
  const front = L*(head==='shark' ? .457 : .485), span = L*reach, hinge = front-span;
  const jawLine = mouthLine(spec);
  const breadth = Math.min(L*spec.width*.94,wide(.86)*1.03);
  const lowerDepth = L*(head==='gar' ? .035 : head==='shark' ? .115 : .079);
  const upper = new T.Group(), jaw = new T.Group();
  jaw.name = 'Hinged lower jaw';
  for(const group of [upper,jaw]){
    group.position.set(hinge,0,jawLine);
    parent.add(group);
  }

  const rimAt = (angle,lower)=>{
    const tip = Math.cos(angle);
    const width = breadth*Math.sin(angle)*(1-.18*Math.max(0,tip))*(lower ? .92 : 1);
    // The lip wraps across the nose and curves up where it meets the cheek.
    return new T.Vector3(span*(.46+.54*tip)*(lower ? .98 : 1),width,
      span*.15*(1-tip)*(1-tip)*.5+(lower ? -.85 : .85));
  };
  const lowerRim = a=>rimAt(a,true), upperRim = a=>rimAt(a,false);
  const chinZ = lowerRim(PI/2).z-lowerDepth*.82;
  const roofDepth = L*(head==='shark' ? .064 : .051);
  const chin = mouthSurface(lowerRim,new T.Vector3(span*.46,0,chinZ),chinCoat,false,belly,
    new T.Color(belly).lerp(new T.Color(middle),.31));
  chin.name = 'Sculpted lower jaw';
  jaw.add(chin);
  const floor = mouthSurface(lowerRim,new T.Vector3(span*.46,0,-lowerDepth*.30),softTissue,true,'#b26b6b','#471e24');
  const roof = mouthSurface(upperRim,new T.Vector3(span*.46,0,roofDepth*.65),softTissue,false,'#79414a','#34151e');
  floor.name = 'Mouth floor'; roof.name = 'Palate';
  jaw.add(floor);
  upper.add(roof);
  const tongueRoot = span*.53;
  const tongueRim = angle=>new T.Vector3(tongueRoot+span*.31*Math.cos(angle),breadth*.63*Math.sin(angle),-lowerDepth*.25);
  const tongue = mouthSurface(tongueRim,new T.Vector3(tongueRoot,0,-lowerDepth*.25+L*.042),softTissue,true,'#aa5c62','#d08b89');
  tongue.name = 'Tongue';
  jaw.add(tongue);

  const upperTeeth = new T.Group(), lowerTeeth = new T.Group();
  upperTeeth.name = 'Upper teeth'; lowerTeeth.name = 'Lower teeth';
  upper.add(upperTeeth); jaw.add(lowerTeeth);
  const archAngle = head==='gar' ? 1.82 : 1.75;
  const toothWidth = Math.min(L*.038, (span+breadth*.74)/(teeth*1.50));
  const shark = head==='shark'||head==='hammer';
  const gumCurves = [];
  for(const [group,row,lower] of [[upper,upperTeeth,false],[jaw,lowerTeeth,true]]){
    const points = Array.from({length:25},(_,i)=>rimAt(archAngle*(i/12-1),lower));
    const gum = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),40,L*.0075,7,false),gums);
    group.add(gum);
    gumCurves.push(gum);
    const count = teeth*2;
    for(let i=0;i<count;i++){
      const a = archAngle*.91*(i/(count-1)*2-1)+(lower?.035:0);
      const point = rimAt(a,lower);
      const tangent = rimAt(a+.01,lower).sub(rimAt(a-.01,lower));
      const tooth = new T.Mesh(age4Tooth,enamel);
      tooth.position.set(point.x-span*.013,point.y*.96,point.z+(lower?.003:-.003)*L);
      tooth.rotation.z = Math.atan2(tangent.y,tangent.x);
      const taper = .71+.29*Math.cos(a*.88);
      const length = L*(shark?.045:head==='flowerhorn'?.024:.036)*taper*(lower?.82:1);
      tooth.scale.set(toothWidth*taper,toothWidth*(shark?.62:.87),lower ? length : -length);
      row.add(tooth);
    }
  }

  // The lining spans the complete aperture, with the centre set back inside
  // the head. It flexes between the palate and the lower jaw as the jaws move.
  const sides=48, rings=9, recessPositions=[0,0,0], recessColours=[], recessIndices=[];
  const innerColour=new T.Color('#29131c'), edgeColour=new T.Color('#874953'), colour=new T.Color();
  recessColours.push(innerColour.r,innerColour.g,innerColour.b);
  for(let row=1;row<=rings;row++){
    for(let i=0;i<sides;i++){
      recessPositions.push(0,0,0);
      colour.copy(innerColour).lerp(edgeColour,(row/rings)**2.4*.82);
      recessColours.push(colour.r,colour.g,colour.b);
      const n=1+(row-1)*sides+i, next=1+(row-1)*sides+(i+1)%sides;
      if(row===1) recessIndices.push(0,n,next);
      else recessIndices.push(n-sides,n,next,n-sides,next,next-sides);
    }
  }
  const recessGeometry = new T.BufferGeometry();
  recessGeometry.setIndex(recessIndices);
  recessGeometry.setAttribute('position',new T.Float32BufferAttribute(recessPositions,3));
  recessGeometry.setAttribute('color',new T.Float32BufferAttribute(recessColours,3));
  const recessMaterial = softTissue.clone();
  recessMaterial.side = T.DoubleSide;
  recessMaterial.roughness=.60;
  const recess = new T.Mesh(recessGeometry,recessMaterial);
  recess.name = 'Recessed throat';
  recess.frustumCulled = false;
  upper.add(recess);
  const opening = head==='whale' ? .73 : head==='flowerhorn' ? .67 : shark ? .84 : .80;
  const gap = Math.sin(opening)*span;
  const intake = {
    frame:parent,
    entrance:new T.Vector3(front+L*.024,0,jawLine-gap*.43),
    throat:new T.Vector3(hinge+span*.32,0,jawLine-gap*.25),
  };
  let lastAmount;
  function pose(amount){
    if(lastAmount===amount) return;
    lastAmount = amount;
    const angle = amount*opening;
    jaw.rotation.y = angle;
    jaw.position.z=jawLine+L*.013*(1-amount);
    upperTeeth.visible = lowerTeeth.visible = amount>.13;
    for(const piece of [floor,roof,tongue,recess,...gumCurves]) piece.visible = amount>.045;
    if(!recess.visible) return;
    const cos=Math.cos(angle), sin=Math.sin(angle), points=recessGeometry.attributes.position;
    const rearX=span*.11, rearZ=-sin*span*.26;
    points.setXYZ(0,rearX,0,rearZ);
    for(let i=0;i<sides;i++){
      const theta=i/sides*2*PI, vertical=Math.sin(theta);
      const u=1.64*Math.cos(theta);
      const topLip=upperRim(u), lowerLip=lowerRim(u);
      const lowerX=lowerLip.x*cos+lowerLip.z*sin, lowerZ=lowerLip.z*cos-lowerLip.x*sin;
      const weight=.5+.5*Math.sign(vertical)*Math.sqrt(Math.abs(vertical));
      const x=lowerX+(topLip.x-lowerX)*weight;
      const y=lowerLip.y+(topLip.y-lowerLip.y)*weight;
      const z=lowerZ+(topLip.z-lowerZ)*weight;
      for(let row=1;row<=rings;row++){
        const r=row/rings, depth=r**.93;
        points.setXYZ(1+(row-1)*sides+i,rearX+(x-rearX)*depth-span*.015,y*r*.98,rearZ+(z-rearZ)*r);
      }
    }
    points.needsUpdate=true;
    recessGeometry.computeVertexNormals();
  }
  pose(0);
  return {pose,intake};
}

function bigSwimmer(spec,skinPanel){
  const {name,len:L,head,tail,mark,crest,motion,colours:[back,middle,belly,shine]} = spec;
  const marine = ['shark','hammer','orca','whale'].includes(head);
  const isRibbon = tail==='ribbon';
  const width = L*spec.width, height = L*spec.height*(['shark','short','orca','whale'].includes(head)?1.21:1.04);
  const mid = isRibbon ? curve([[0,-32],[.15,-46],[.36,-22],[.55,-4],[.74,2],[1,0]]) : ()=>0;
  const shapeBase = shape(L,width,height);
  if(head==='shark'){
    shapeBase.wide = [[0,width*.10],[.20,width*.42],[.43,width*.85],[.65,width],[.81,width*.95],[.94,width*.73],[.985,width*.37],[1,width*.09]];
    shapeBase.top = [[0,height*.12],[.29,height*.59],[.55,height],[.73,height*.96],[.88,height*.79],[.96,height*.62],[.99,height*.39],[1,height*.13]];
  }else if(head==='whale'){
    shapeBase.top = [[0,height*.12],[.34,height*.54],[.58,height*.76],[.78,height],[.94,height*.93],[1,height*.36]];
    shapeBase.wide = [[0,width*.08],[.36,width*.59],[.64,width*.86],[.87,width],[.98,width*.83],[1,width*.40]];
  }else if(name==='barracuda'){
    shapeBase.top = [[0,height*.10],[.38,height*.65],[.63,height*.88],[.74,height],[.89,height*.63],[1,height*.16]];
  }else if(head==='gar'){
    shapeBase.top = [[0,height*.19],[.32,height*.77],[.60,height],[.73,height*.72],[.80,height*.31],[.98,height*.23],[1,height*.14]];
  }else if(isRibbon || head==='snake'){
    shapeBase.top = [[0,height*.12],[.23,height*.56],[.46,height*.93],[.73,height],[.92,height*.71],[1,height*.2]];
  }
  shapeBase.bot = [[0,height*.19],[.34,height*.82],[.60,height*.96],[.70,height*.79],[.82,height*.27],[.95,height*.18],[1,height*.075]];
  if(head==='short') shapeBase.bot[3][1]=height*.93;
  const [finBack,finMiddle] = spec.finColours ?? [back,middle];
  const flipperSkin = age4FinSkin(finBack,finMiddle,marine), membraneSkin = finMembraneSkin(finBack,finMiddle,belly,marine);
  const finThickness = L*(marine?.046:isRibbon?.012:.018);
  return fish({name,len:L,reach:L*.35,skin:'age4-'+name,skinPanel,speed:motion.cruise,tilt:tail==='fluke'?1.04:1.34,aquarium:true,
    ...shapeBase,mid,bodyWave:motion.wave,motion,fluke:tail==='fluke',bellyWidth:bellyFullness,metal:marine?.015:.045,pale:flipperSkin,fine:1,finThickness,
    finish:{roughness:marine?.47:.49,clearcoat:.25,clearcoatRoughness:.38,envMapIntensity:.21,bumpScale:marine?.92:1.56,underwater:true,caustics:1.18},
    relief:head==='shark'||head==='hammer' ? 'denticles' : marine||isRibbon ? 'smooth' : 'scales',
    pectoral:marine?.154:isRibbon?.065:.104,pec:head==='whale'?.64:.70,
    eye:head==='hammer' ? null : {u:head==='gar'?.77:head==='whale'?.80:.86,z:height*(head==='whale'?.22:head==='shark'?.47:.37),r:L*(head==='shark'?.039:marine?.029:.036),iris:marine?'#466175':'#ad884d',rim:back},
    mouthReach:L*.48,jawLine:mouthLine(spec),jaw:(parent,wide)=>wideJaw(parent,spec,wide),barbel:name==='silver-arowana' ? belly : undefined,
    paint(g,b){
      bands(g,[[0,back],[.26,middle],[.53,middle],[.64,belly],[1,belly]]);
      if(head==='shark' || head==='hammer'){
        // Countershading follows the cheek and belly, with a soft natural edge.
        g.fillStyle=belly;
        g.beginPath();
        g.moveTo(0,177);
        g.bezierCurveTo(170,182,460,188,650,160);
        g.bezierCurveTo(798,154,886,149,1024,113);
        g.lineTo(SW,SH); g.lineTo(0,SH); g.fill();
        glow(g,850,84,165,48,shine+'64');
      }
      if(head==='orca'){
        bands(g,[[0,back],[.17,back],[.46,middle],[.66,middle],[.79,belly],[1,belly]]);
        oval(g,belly,786,106,65,21);
        oval(g,belly,155,192,87,28);
      }
      glow(g,548,102,440,73,shine+'58');
      // Colour the underside of the snout where it forms the roof of the open mouth.
      const palate=g.createLinearGradient(0,SH*.79,0,SH);
      palate.addColorStop(0,'#5d313900'); palate.addColorStop(1,'#5d3139aa');
      g.fillStyle=palate;
      g.beginPath(); g.moveTo(SW*.76,SH); g.quadraticCurveTo(SW*.88,SH*.79,SW,SH*.79);
      g.lineTo(SW,SH); g.fill();
      if(mark==='spots' || mark==='speckled'){
        for(let i=0;i<52;i++) oval(g,mark==='spots'?back+'c0':belly+'bf',50+rnd()*900,26+rnd()*184,4+rnd()*(mark==='spots'?28:9),3+rnd()*9);
      }
      if(mark==='chevrons' || mark==='lines'){
        g.strokeStyle = back+'b0'; g.lineWidth = mark==='lines'?8:28;
        g.beginPath();
        if(mark==='lines') for(let y=36;y<158;y+=24){ g.moveTo(20,y); g.quadraticCurveTo(344,y+15,779,y-9); }
        else for(let x=127;x<766;x+=94){ g.moveTo(x,28); g.lineTo(x+37,87); g.lineTo(x+60,103); }
        g.stroke();
      }
      if(!marine && !isRibbon) scales(g,b,{rx:mark==='scales'?33:19,ry:mark==='scales'?23:12,from:30,to:825,edge:back+'74',shine:belly+'6b'});
      if(head==='shark' || head==='hammer') for(let i=0;i<5;i++) sharkGill(g,b,735-i*23,101+i*5);
      else if(!marine) fishGill(g,b,775,back);
    },
    fins({X,top,bot}){
      const end = X(0), spread = L*(tail==='fork'?.27:isRibbon?.075:.17), extension = L*(isRibbon?.13:.26);
      let tailFin;
      if(tail==='fluke'){
        tailFin = fin([[end,-L*.034,0],[end+L*.09,0,0],[end,L*.034,0]],
          [[end-extension*.66,-L*.32,L*.015],[end-extension*.98,-L*.15,L*.025],[end-extension*.37,0,0],[end-extension*.98,L*.15,-L*.01],[end-extension*.66,L*.32,0]],membraneSkin,.99,true,true);
      }else{
        const edge = tail==='fork' ? [[end-extension,spread],[end-extension*.45,0],[end-extension,-spread*.83]]
          : [[end-extension*.36,mid(0)+spread*.68],[end-extension,mid(0)],[end-extension*.54,mid(0)-spread*.72]];
        tailFin = fin([[end,mid(0)+top(.05)*.64],[end+2,mid(.01)],[end,mid(0)-bot(.05)*.67]],edge,membraneSkin,.98,true,true);
      }
      const longFin = ['eel','snake'].includes(head), start = longFin?.08:.27, finish = longFin?.80:.61;
      const dorsal = fin([[X(start),mid(start)+top(start)-1],[X(.42),mid(.42)+top(.42)-1],[X(finish),mid(finish)+top(finish)-1]],
        [[X(start-.06),mid(start)+top(start)+L*crest*.32],[X(marine?.43:.37),mid(.44)+top(.44)+L*crest],[X(finish-.04),mid(finish)+top(finish)+L*crest*.08]],membraneSkin,.97,true,true);
      if(marine || isRibbon) return [tailFin,dorsal];
      const anal = fin([[X(.19),-bot(.19)],[X(.34),-bot(.34)],[X(.54),-bot(.54)]],
        [[X(.10),-bot(.19)-L*.04],[X(.29),-bot(.34)-L*(head==='short'?.11:.065)],[X(.53),-bot(.54)-L*.02]],membraneSkin,.94,true,true);
      return [tailFin,dorsal,anal];
    },
    more(parent,parts,{X,wide,top}){
      if(head==='shark'){
        for(const side of [-1,1]){
          const u=.948, x=X(u), y=side*wide(u)*.86, z=top(u)*.46;
          const nostril=lump(parent,'#3b5567',L*.013,L*.004,L*.006,x,y,z,{roughness:.66});
          nostril.rotation.y=-.32;
          parts.push([nostril,x,y]);
        }
      }
      if(head==='hammer'){
        const x=X(.92), z=height*.24;
        const blade=lump(parent,middle,L*.077,L*.237,height*.38,x,0,z);
        parts.push([blade,x,0]);
        for(const side of [-1,1]){
          const y=side*L*.209;
          parts.push([eye(parent,x+L*.022,y,z+height*.17,L*.024,side,'#585059',back,true),x,y]);
        }
      }
    },
  });
}

// everyone in the pool; the later ones are on top
const R = '#e8401f', K = '#1d1a1c', O = '#f5851f';
const pondFish = [arowana,
    ()=>koi('koi',150,1,[[O,230,75,110,120],[K,370,60,55,70],[O,560,55,125,110],[K,700,110,55,65],[O,930,60,90,110],[K,120,120,45,50],[K,480,170,42,42]]),
    ()=>koi('redkoi',158,1.05,[[R,230,80,125,135],[R,550,75,115,120],[R,920,30,95,100],[R,740,190,55,50]]),
    ()=>koi('spotkoi',158,0.95,[[O,250,90,130,135],[K,400,110,55,62],[O,620,45,120,115],[K,720,115,52,58],[O,930,55,85,100],[K,150,70,48,52]]),
    goldfish, flowerhorn, ()=>angelfish('angelfish',0.9), ()=>angelfish('angelfish2',1), ()=>tetra('tetra',1.5), ()=>tetra('tetra2',1.65)];
const bigFish = (spec,panel)=>spec.name==='flowerhorn-cichlid' ? flowerhorn(true) : bigSwimmer(spec,panel);
makeSwimmers = (aquarium=false,liveFood=false,reef=false)=>{
  if(aquarium){
    const pondSeed = seed;
    seed = 37;
    const group = liveFood ? wideWater.map(bigFish) : tankFish.map(aquariumFish);
    if(reef){
      seed = 37;
      const big = wideWater.map(bigFish);
      seed = pondSeed;
      const pond = [...pondFish.map(make=>make()),seahorse()];
      pond.find(s=>s.name==='flowerhorn').name = 'pond-flowerhorn';
      group.unshift(...pond);
      group.push(...big);
    }
    seed = pondSeed;
    return group;
  }
  const list = [()=>starfish('starfish','#e0651a','#a83c08','#ffd08a'), ()=>starfish('redstar','#d02828','#8a0c10','#ffb8a0'), ()=>starfish('goldstar','#f0a815','#b86a04','#fff0a8'),
    ()=>snail('snail'), ()=>snail('snail2'), ...pondFish,
    snake, ()=>duck('duck'), ()=>duck('duckling1'), ()=>duck('duckling2'), turtle, seahorse, ()=>frog('frog'), ()=>frog('frog2')];
  return list.map(make=>make());
};
makeSwimmers.setCount = count=>{ all = count; };
})();
