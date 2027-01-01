// The 3D friends. Feet stand at y=0, they look towards +z.
// Uses part(), box(), ball(), mat() and glow from robot.js (called after it has started).

const V = (x,y,z)=>new THREE.Vector3(x,y,z);
const flatMat = c=>new THREE.MeshBasicMaterial({color:c});
const metal = (c,m=0.45,r=0.4)=>new THREE.MeshStandardMaterial({color:c,metalness:m*0.6,roughness:r});

// box with soft corners
function rbox(w,h,d,r=0.2,curveSegments=8,bevelSegments=4){
  r = Math.min(r,w/2-0.01,h/2-0.01,d/2-0.01);
  const x = w/2-r, y = h/2-r, s = new THREE.Shape();
  s.absarc(x,y,r,0,Math.PI/2); s.absarc(-x,y,r,Math.PI/2,Math.PI);
  s.absarc(-x,-y,r,Math.PI,Math.PI*1.5); s.absarc(x,-y,r,Math.PI*1.5,Math.PI*2);
  const g = new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelThickness:r,bevelSize:r*0.6,bevelSegments,curveSegments});
  g.center(); return g;
}
function egg(g,m,x,y,z,rx,ry,rz){ const p = part(g,ball(1),m,x,y,z); p.scale.set(rx,ry,rz); return p; }
// a round stick from one point to another
function stick(g,m,a,b,r1,r2=r1){
  const d = b.clone().sub(a);
  const p = part(g,new THREE.CylinderGeometry(r2,r1,d.length(),20),m,0,0,0);
  p.position.copy(a).addScaledVector(d,0.5);
  p.quaternion.setFromUnitVectors(V(0,1,0),d.normalize()); return p;
}
function ring(g,m,x,y,z,r,t){ return part(g,new THREE.TorusGeometry(r,t,10,32),m,x,y,z); }
// a moving part: turns about its joint (x,y,z)
function joint(parent,limb,x,y,z,tip,phase){
  const g = new THREE.Group(); g.position.set(x,y,z); parent.add(g);
  g.userData = {limb, rest:tip, base:g.position.clone(), phase};
  return g;
}

function tinRobot(){
  const inner = new THREE.Group(), limbs = [];
  const teal = metal(0x4f8f94), silver = metal(0xc3c9cc,0.7,0.35), dim = metal(0x565b5e,0.6,0.45);
  const red = metal(0xa3262a), cream = mat(0xd9d3c3), brass = metal(0xb08d57,0.7,0.35), yellow = flatMat(0xffb300);

  part(inner,rbox(3.4,3.2,1.9,0.25),silver,0,5.3,0);
  part(inner,rbox(2.55,1.75,0.2,0.12),red,0,5.85,0.98);
  part(inner,rbox(2.2,1.4,0.2,0.1),cream,0,5.85,1.05);
  [-1,1].forEach(s=>{
    part(inner,rbox(0.95,1.15,0.15,0.05),brass,s*1.05,4.3,0.98);
    for(let i=0;i<3;i++) part(inner,box(0.7,0.08,0.08),dim,s*1.05,3.92+i*0.16,1.08);
    egg(inner,s<0?teal:yellow,s*1.05,4.55,1.08,0.24,0.24,0.18);
  });
  [4.75,4.3,3.95].forEach(y=>{ ring(inner,dim,0,y,1.02,0.15,0.06); egg(inner,red,0,y,1.0,0.11,0.11,0.11); });
  for(let i=-5;i<=5;i++) [6.78,3.82].forEach(y=>egg(inner,dim,i*0.3,y,0.97,0.05,0.05,0.05));
  stick(inner,dim,V(0,6.8,0),V(0,7.3,0),0.45);
  // wind-up key on the back
  stick(inner,brass,V(0,5.4,-0.9),V(0,5.4,-1.5),0.14);
  [-1,1].forEach(s=>ring(inner,brass,s*0.42,5.4,-1.55,0.36,0.11));

  const head = joint(inner,'head',0,7.15,0,V(0,2.2,0)); limbs.push(head);
  part(head,rbox(2.5,1.75,1.5,0.2),silver,0,0.95,0);
  [-1,1].forEach(s=>{
    ring(head,silver,s*0.55,1.3,0.78,0.36,0.09);
    egg(head,flatMat(0xd8262c),s*0.55,1.3,0.74,0.32,0.32,0.12);
    egg(head,flatMat(0x3a0508),s*0.55,1.3,0.84,0.12,0.12,0.08);
    ring(head,dim,s*0.82,0.55,0.78,0.19,0.05); egg(head,red,s*0.82,0.55,0.75,0.1,0.1,0.1);
    stick(head,brass,V(s*1.2,0.95,0),V(s*1.6,0.95,0),0.3);
    stick(head,dim,V(s*1.0,1.8,0),V(s*1.05,2.85,0),0.05);
    egg(head,silver,s*1.05,2.9,0,0.13,0.13,0.13);
  });
  part(head,rbox(0.45,0.22,0.15,0.05),dim,0,0.92,0.78);
  part(head,rbox(0.9,0.26,0.14,0.08),red,0,0.46,0.78);
  stick(head,dim,V(0,1.8,0),V(0,2.05,0),0.65);
  egg(head,silver,0,2.05,0,0.6,0.42,0.6);

  [-1,1].forEach(s=>{
    const a = joint(inner,'arm',s*2.05,6.4,0,V(s*0.35,-3.6,0)); limbs.push(a);
    stick(a,brass,V(-s*0.4,0,0),V(s*0.45,0,0),0.3);
    egg(a,teal,0,0,0,0.5,0.5,0.55);
    part(a,rbox(0.62,1.55,0.7,0.12),teal,s*0.12,-0.95,0);
    part(a,rbox(0.78,0.22,0.85,0.06),silver,s*0.15,-1.85,0);
    part(a,rbox(0.66,0.95,0.72,0.12),silver,s*0.22,-2.45,0);
    egg(a,dim,s*0.27,-3.05,0,0.27,0.27,0.27);
    [-1,1].forEach(f=>{
      stick(a,brass,V(s*0.27,-3.1,0),V(s*0.27+f*0.34,-3.45,0.1),0.13,0.11);
      stick(a,brass,V(s*0.27+f*0.34,-3.45,0.1),V(s*0.27+f*0.14,-3.85,0.15),0.11,0.07);
    });

    const l = joint(inner,'leg',s*0.85,3.7,0,V(0,-3.6,0),s<0?0:Math.PI); limbs.push(l);
    part(l,rbox(0.85,2.8,0.95,0.12),teal,0,-1.4,0);
    [-1,1].forEach(f=>part(l,box(0.08,2.5,0.08),silver,f*0.25,-1.4,0.5));
    part(l,rbox(1.05,0.3,1.15,0.06),silver,0,-1.65,0);
    part(l,rbox(1.4,0.55,1.9,0.22),silver,0,-3.25,0.3);
    part(l,rbox(1.55,0.2,2.05,0.08),dim,0,-3.6,0.3);
  });
  return {inner, limbs, mid:5, zones:{body:[silver], joints:[brass,dim], parts:[teal,red]}, turned:0};
}

function bigRobot(){
  const inner = new THREE.Group(), limbs = [];
  const shell = metal(0xd5cec0,0.25,0.45), grey = metal(0x4b5058,0.55,0.4), black = metal(0x10151b,0.2,0.3);
  const cyan = flatMat(0x35f0e4), amber = flatMat(0xf4b41a);
  const stripes = (g,x,y,z)=>{
    part(g,box(0.85,0.42,0.06),amber,x,y,z);
    [-0.25,0.05,0.35].forEach(d=>part(g,box(0.14,0.5,0.07),black,x+d-0.05,y,z+0.01).rotation.z = -0.6);
  };

  part(inner,rbox(3.1,2.1,1.8,0.45),grey,0,6.7,0);
  part(inner,rbox(1.9,0.55,0.4,0.15),shell,0,7.55,0.85);
  [-1,1].forEach(s=>part(inner,rbox(0.95,0.95,0.4,0.2),shell,s*1.2,6.4,0.85).rotation.z = s*0.35);
  part(inner,rbox(1.2,1.1,0.35,0.15),grey,0,6.75,1.0);
  [6.95,6.55].forEach(y=>part(inner,rbox(0.85,0.18,0.12,0.06),cyan,0,y,1.2));
  part(inner,rbox(1.8,0.9,1.3,0.25),grey,0,5.45,0);
  part(inner,rbox(2.7,0.8,1.6,0.25),grey,0,4.8,0);
  part(inner,rbox(1.1,1.3,0.5,0.2),shell,0,4.55,0.8);
  [-1,1].forEach(s=>part(inner,rbox(0.18,0.65,0.15,0.07),cyan,s*1.2,4.75,0.85).rotation.z = s*0.45);
  stick(inner,grey,V(0,7.6,0),V(0,8.25,0),0.5);
  // back pack with lights
  part(inner,rbox(2.0,1.9,0.7,0.25),shell,0,6.55,-1.15);
  [-0.45,0.45].forEach(x=>part(inner,rbox(0.22,1.1,0.12,0.08),cyan,x,6.55,-1.55));
  ring(inner,cyan,0,7.95,0,0.53,0.05).rotation.x = Math.PI/2;

  const head = joint(inner,'head',0,8.1,0,V(0,2,0)); limbs.push(head);
  part(head,rbox(2.3,1.45,1.4,0.45),shell,0,0.8,0);
  part(head,rbox(1.65,0.95,0.2,0.3),black,0,0.75,0.72);
  [-1,1].forEach(s=>{
    ring(head,cyan,s*0.42,0.85,0.86,0.17,0.045);
    egg(head,cyan,s*1.22,0.8,0,0.14,0.38,0.38);
  });
  ring(head,cyan,0,0.72,0.86,0.28,0.04).geometry = new THREE.TorusGeometry(0.25,0.04,8,24,Math.PI*0.7);
  head.children[head.children.length-1].rotation.z = Math.PI*1.15;
  part(head,rbox(0.55,0.14,0.14,0.05),cyan,0,1.4,0.68);
  stick(head,grey,V(0,1.5,0),V(0,2.25,0),0.09);
  egg(head,cyan,0,2.33,0,0.16,0.2,0.16);

  [-1,1].forEach(s=>{
    const a = joint(inner,'arm',s*2.05,7.2,0,V(s*0.9,-3.9,0)); limbs.push(a);
    egg(a,grey,-s*0.3,0,0,0.6,0.6,0.6);
    part(a,rbox(1.8,1.55,1.8,0.45),shell,s*0.45,0.25,0);
    stripes(a,s*0.45,0.2,0.93);
    part(a,rbox(0.9,0.24,0.2,0.08),cyan,s*0.55,-0.45,0.86);
    stick(a,grey,V(s*0.4,1.0,0),V(s*0.4,1.45,0),0.1);
    stick(a,grey,V(s*1.1,1.0,0),V(s*1.1,1.45,0),0.1);
    stick(a,grey,V(s*0.32,1.45,0),V(s*1.18,1.45,0),0.12);
    stick(a,grey,V(s*0.45,-0.4,0),V(s*0.65,-1.6,0),0.38);
    egg(a,grey,s*0.66,-1.7,0,0.48,0.48,0.48);
    part(a,rbox(1.05,1.6,1.1,0.35),shell,s*0.82,-2.55,0).rotation.z = s*0.12;
    part(a,rbox(0.16,0.8,0.14,0.06),cyan,s*1.18,-2.55,0.58).rotation.z = s*0.12;
    part(a,rbox(0.8,0.7,0.85,0.2),grey,s*0.95,-3.7,0);
    [-0.27,0,0.27].forEach(d=>stick(a,grey,V(s*0.95+d,-3.9,0.15),V(s*0.95+d*1.1,-4.55,0.3),0.13,0.1));

    const l = joint(inner,'leg',s*0.95,4.5,0,V(s*0.4,-4.4,0),s<0?0:Math.PI); limbs.push(l);
    egg(l,grey,0,0,0,0.55,0.55,0.55);
    part(l,rbox(1.05,1.5,1.15,0.35),shell,s*0.1,-0.8,0);
    egg(l,grey,s*0.2,-1.8,0,0.52,0.52,0.52);
    ring(l,cyan,s*0.2,-1.8,0.55,0.25,0.06);
    part(l,rbox(1.3,1.9,1.35,0.35),grey,s*0.3,-2.95,0);
    part(l,rbox(0.55,1.2,0.3,0.12),shell,s*0.7,-2.9,0.65);
    [-0.25,0,0.25].forEach(d=>part(l,box(0.3,0.12,0.06),amber,s*0.02,-2.85+d,0.72).rotation.z = s*0.55);
    part(l,rbox(1.75,0.75,2.1,0.3),shell,s*0.4,-4.05,0.25);
    part(l,rbox(0.7,0.2,0.12,0.06),cyan,s*0.4,-4.18,1.32);
    part(l,rbox(1.85,0.22,2.2,0.08),grey,s*0.4,-4.4,0.25);
  });
  return {inner, limbs, mid:5.25, zones:{body:[shell], joints:[grey], parts:[cyan,amber]}, turned:0};
}

function robotCat(){
  const inner = new THREE.Group(), limbs = [];
  const coat = metal(0x9aa0a8,0.3,0.5), dim = metal(0x3f444d,0.35,0.45), face = metal(0x0b0f16,0.1,0.15);
  const cyan = flatMat(0x57e6ff);

  egg(inner,coat,0,2.55,-0.5,1.25,1.15,1.9);
  egg(inner,dim,0,2.5,0.4,1.1,1.05,1.0);
  ring(inner,cyan,0,2.5,1.38,0.4,0.07).geometry = new THREE.TorusGeometry(0.42,0.07,8,24,Math.PI*0.6);
  inner.children[inner.children.length-1].rotation.z = Math.PI*1.2;
  stick(inner,dim,V(0,3.0,0.6),V(0,3.7,1.0),0.6);

  const head = joint(inner,'head',0,3.6,1.0,V(0,2.4,0)); limbs.push(head);
  egg(head,coat,0,1.15,0.15,1.75,1.45,1.35);
  egg(head,face,0,1.05,0.62,1.45,1.12,1.0);
  [-1,1].forEach(s=>{
    egg(head,cyan,s*0.55,1.25,1.57,0.2,0.3,0.08).rotation.y = s*0.35;
    const ear = part(head,new THREE.ConeGeometry(0.62,1.3,4),dim,s*1.05,2.6,0); ear.rotation.z = -s*0.35;
    const inside = part(head,new THREE.ConeGeometry(0.34,0.8,4),face,s*1.05,2.5,0.27); inside.rotation.z = -s*0.35;
    egg(head,coat,s*1.68,1.05,0.1,0.22,0.6,0.6);
    ring(head,cyan,s*1.9,1.05,0.1,0.36,0.08).rotation.y = Math.PI/2;
  });
  const smile = part(head,new THREE.TorusGeometry(0.34,0.06,8,24,Math.PI*0.75),cyan,0,0.82,1.64);
  smile.rotation.z = Math.PI*1.125;

  // four legs: opposite corners step together
  [[-1,1,0],[1,1,Math.PI],[-1,-1,Math.PI],[1,-1,0]].forEach(([s,f,phase])=>{
    const l = joint(inner,'leg',s*0.85,2.2,f>0?0.75:-1.55,V(0,-2.1,0.2),phase); limbs.push(l);
    egg(l,coat,s*0.12,0,0,0.55,0.7,0.65);
    stick(l,dim,V(s*0.12,-0.3,0),V(s*0.15,-1.0,f>0?0.1:-0.2),0.36,0.3);
    stick(l,coat,V(s*0.15,-1.0,f>0?0.1:-0.2),V(s*0.15,-1.75,0.15),0.34,0.4);
    egg(l,coat,s*0.15,-1.85,0.4,0.55,0.36,0.7);
    if(f>0) ring(l,cyan,s*0.66,0,0,0.3,0.07).rotation.y = Math.PI/2;
  });

  const tail = joint(inner,'tail',0,3.0,-2.2,V(0,2.4,-0.8)); limbs.push(tail);
  const path = [V(0,0,0),V(0,0.35,-0.75),V(0,1.1,-1.15),V(0,1.95,-1.05),V(0,2.5,-0.6)];
  for(let i=0;i<4;i++){
    stick(tail,i%2?dim:coat,path[i],path[i+1],0.3-i*0.02,0.28-i*0.02);
    egg(tail,dim,path[i+1].x,path[i+1].y,path[i+1].z,0.27-i*0.02,0.27-i*0.02,0.27-i*0.02);
  }
  return {inner, limbs, mid:3.3, zones:{body:[coat], joints:[dim], parts:[cyan]}, turned:-0.6};
}

// black tiger stripes on white, so any coat colour can show through
function stripeArt(base='#fff',ink='#21130c'){
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0,0,256,256);
  g.fillStyle = ink;
  // short pointed stripes down both sides and the back; the front (u=0.75) stays clear
  [[0,1],[128,-1],[256,-1],[0,-1],[128,1],[256,1]].forEach(([x,dir],n)=>{
    for(let i=0;i<4;i++){
      const y = 30+i*56+(n%2)*14;
      g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+dir*28,y+2,x+dir*52,y+16);
      g.quadraticCurveTo(x+dir*24,y+16,x,y+18); g.fill();
    }
  });
  const t = new THREE.CanvasTexture(c);
  if(THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function robotTiger(night){
  const inner = new THREE.Group(), limbs = [];
  const coat = metal(night?0xffffff:0xf2820f,0.2,0.45); coat.map = night || stripeArt();
  const fur = mat(0xfff3df), dim = metal(0x2a2321,0.4,0.45), grey = metal(0x777d85,0.7,0.35);
  const green = flatMat(0x58c322), black = flatMat(0x120c0a), white = flatMat(0xffffff), pink = mat(0xe5737a), line = flatMat(night?0xffc62b:0x21130c);

  egg(inner,coat,0,4.5,0,1.35,1.5,1.0);
  egg(inner,fur,0,4.1,0.62,0.7,0.9,0.45);
  [3.75,4.1,4.45].forEach(y=>part(inner,box(0.95,0.05,0.05),dim,0,y,1.08));
  egg(inner,grey,0,5.2,0.95,0.32,0.36,0.12);
  egg(inner,coat,0,5.2,1.03,0.22,0.26,0.1);
  egg(inner,dim,0,3.15,0,0.95,0.45,0.8);
  egg(inner,coat,0,2.85,0,1.0,0.55,0.82);
  stick(inner,dim,V(0,5.7,0),V(0,6.2,0.1),0.5);

  const head = joint(inner,'head',0,5.95,0.1,V(0,2.6,0)); limbs.push(head);
  egg(head,coat,0,1.45,0,1.8,1.55,1.4);
  egg(head,fur,0,0.78,0.92,0.85,0.55,0.62);
  [-1,1].forEach(s=>{
    egg(head,fur,s*1.05,0.82,0.6,0.8,0.55,0.65).rotation.z = s*0.3;
    egg(head,fur,s*0.62,2.05,1.1,0.52,0.2,0.2).rotation.z = s*0.32;
    egg(head,white,s*0.62,1.55,1.24,0.4,0.4,0.16);
    egg(head,green,s*0.6,1.53,1.37,0.29,0.31,0.08);
    egg(head,black,s*0.59,1.52,1.45,0.14,0.18,0.05);
    egg(head,white,s*0.52,1.65,1.5,0.06,0.06,0.03);
    const ear = part(head,new THREE.ConeGeometry(0.68,1.1,20),coat,s*1.25,2.75,-0.1); ear.rotation.z = -s*0.45;
    const inside = part(head,new THREE.ConeGeometry(0.38,0.7,20),fur,s*1.22,2.68,0.2); inside.rotation.z = -s*0.45;
    [1.35,1.0,0.65].forEach((y,i)=>stick(head,line,V(s*1.83,y,0.15),V(s*1.35,y-0.12,0.95),0.09,0.02));
    [0.85,0.68].forEach((y,i)=>stick(head,white,V(s*0.55,y,1.45),V(s*1.7,y+0.15-i*0.3,1.2),0.015));
  });
  [[0,2.95,0.55,0.16],[-0.4,2.8,0.75,0.1],[0.4,2.8,0.75,0.1]].forEach(([x,y,z,r])=>stick(head,line,V(x*1.5,y+0.05,z-0.5),V(x*0.5,y-0.55,z+0.62),r,0.02));
  egg(head,pink,0,1.05,1.55,0.23,0.16,0.14);
  egg(head,black,0,0.55,1.42,0.38,0.27,0.14);
  egg(head,pink,0,0.45,1.52,0.24,0.12,0.08);
  [-1,1].forEach(s=>part(head,new THREE.ConeGeometry(0.07,0.2,8),white,s*0.2,0.68,1.55).rotation.z = Math.PI);

  [-1,1].forEach(s=>{
    const a = joint(inner,'arm',s*1.45,5.15,0,V(s*1.5,-2.6,0.3)); limbs.push(a);
    egg(a,coat,0,0,0,0.55,0.55,0.55);
    stick(a,coat,V(s*0.15,-0.1,0),V(s*0.75,-1.15,0),0.36,0.32);
    egg(a,grey,s*0.78,-1.2,0,0.34,0.34,0.34);
    stick(a,coat,V(s*0.8,-1.25,0),V(s*1.25,-2.15,0.2),0.33,0.45);
    egg(a,coat,s*1.42,-2.5,0.3,0.6,0.58,0.45);
    egg(a,dim,s*1.42,-2.55,0.72,0.26,0.24,0.08);
    [-0.34,0,0.34].forEach(d=>{
      egg(a,dim,s*1.42+d,-2.2,0.7,0.11,0.11,0.07);
      part(a,new THREE.ConeGeometry(0.09,0.34,8),fur,s*1.42+d*1.3,-3.05,0.4).rotation.z = Math.PI-d*0.6;
    });

    const l = joint(inner,'leg',s*0.62,2.85,0,V(s*0.4,-2.75,0),s<0?0:Math.PI); limbs.push(l);
    egg(l,dim,0,0,0,0.42,0.42,0.42);
    stick(l,coat,V(0,-0.1,0),V(s*0.2,-1.25,0.1),0.45,0.34);
    egg(l,grey,s*0.2,-1.35,0.1,0.34,0.34,0.34);
    stick(l,coat,V(s*0.22,-1.4,0.1),V(s*0.38,-2.45,0),0.34,0.42);
    egg(l,fur,s*0.4,-2.5,0.35,0.58,0.36,0.78);
    [-0.28,0,0.28].forEach(d=>egg(l,grey,s*0.4+d,-2.68,1.05,0.1,0.1,0.14));
  });

  const tail = joint(inner,'tail',0,3.0,-0.8,V(2.4,0.6,-1)); limbs.push(tail);
  const path = [V(0,0,0),V(0.6,-0.45,-0.7),V(1.6,-0.6,-0.9),V(2.5,-0.15,-0.9),V(2.85,0.8,-0.85)];
  for(let i=0;i<4;i++){
    stick(tail,coat,path[i],path[i+1],0.27,0.27);
    egg(tail,i%2?coat:dim,path[i+1].x,path[i+1].y,path[i+1].z,0.29,0.29,0.29);
  }
  return {inner, limbs, mid:4.4, zones:{body:[coat], joints:[grey,dim], parts:[fur,pink]}, turned:0};
}

// ---- our own heroes ----

// eyes and smile for a soft cartoon face whose front is at depth z
function kidFace(g,y,z){
  [-1,1].forEach(s=>{
    egg(g,flatMat(0xffffff),s*0.45,y,z,0.27,0.31,0.1);
    egg(g,flatMat(0x3b2314),s*0.45,y-0.02,z+0.09,0.16,0.2,0.05);
    egg(g,flatMat(0xffffff),s*0.39,y+0.09,z+0.14,0.05,0.05,0.02);
    egg(g,mat(0xef8b8b),s*0.82,y-0.42,z-0.1,0.2,0.12,0.08);
  });
  part(g,new THREE.TorusGeometry(0.3,0.05,8,20,Math.PI*0.7),flatMat(0x8a2f2f),0,y-0.34,z+0.06).rotation.z = Math.PI*1.15;
}
// two arms and two legs for a child hero
function kidLimbs(inner,limbs,sleeve,skin,glove,trouser,boot){
  [-1,1].forEach(s=>{
    const a = joint(inner,'arm',s*1.1,5.0,0,V(s*0.9,-2.3,0)); limbs.push(a);
    egg(a,sleeve,0,0,0,0.45,0.45,0.45);
    stick(a,sleeve,V(0,0,0),V(s*0.45,-1.1,0),0.33,0.28);
    stick(a,skin,V(s*0.45,-1.1,0),V(s*0.8,-2.0,0.1),0.25,0.22);
    egg(a,glove,s*0.9,-2.3,0.1,0.34,0.38,0.3);
    const l = joint(inner,'leg',s*0.55,2.9,0,V(s*0.1,-2.8,0),s<0?0:Math.PI); limbs.push(l);
    stick(l,trouser,V(0,0,0),V(s*0.08,-2.1,0),0.45,0.34);
    stick(l,boot,V(s*0.07,-1.6,0),V(s*0.1,-2.6,0),0.4,0.38);
    egg(l,boot,s*0.1,-2.6,0.3,0.48,0.32,0.72);
  });
}

function skySana(){
  const inner = new THREE.Group(), body = new THREE.Group(), limbs = [];
  body.position.y = 1.3; inner.add(body); // she floats above the grass
  const suit = mat(0xffc928), teal = mat(0x1aa7a1), skin = mat(0xc98a62), hair = mat(0x2a1a12), lens = metal(0x8fe3ff,0.6,0.15);
  egg(body,suit,0,4.2,0,1.05,1.3,0.75);
  egg(body,teal,0,3.15,0,0.92,0.5,0.7);
  egg(body,teal,0,4.65,0.68,0.3,0.3,0.1);
  stick(body,skin,V(0,5.2,0),V(0,5.7,0),0.3);
  const head = joint(body,'head',0,5.55,0,V(0,2.4,0)); limbs.push(head);
  egg(head,skin,0,1.3,0,1.35,1.3,1.2);
  egg(head,hair,0,1.62,-0.25,1.48,1.3,1.28);
  [-1,1].forEach(s=>{
    egg(head,hair,s*1.1,2.6,-0.2,0.6,0.6,0.6); ring(head,teal,s*0.92,2.33,-0.15,0.3,0.1).rotation.set(1.2,0,s*0.8);
    ring(head,teal,s*0.45,2.25,1.04,0.32,0.09).rotation.x = -0.5; egg(head,lens,s*0.45,2.25,1.02,0.28,0.28,0.08).rotation.x = -0.5;
  });
  kidFace(head,1.25,1.12);
  kidLimbs(body,limbs,suit,skin,teal,suit,teal);
  // rainbow wings
  const feathers = [];
  [-1,1].forEach(s=>{
    const w = joint(body,'wing',s*0.45,4.6,-0.75,V(s*3,0.8,0)); w.userData.side = s; limbs.push(w);
    feathers.push(...[0xff5a5a,0xff9f1c,0xffe14d,0x46c96b,0x3aa0ff,0x9b6bff].map((c,i)=>{
      const len = 3.4-i*0.28, ang = 0.75-i*0.3;
      const m = mat(c);
      egg(w,m,s*Math.cos(ang)*len*0.55,Math.sin(ang)*len*0.55,-i*0.04,len*0.55,0.3,0.1).rotation.z = s*ang;
      return m;
    }));
  });
  return {inner, limbs, mid:5, zones:{body:[suit], joints:[teal], parts:[hair,...feathers]}, turned:0};
}

function boltBot(){
  const inner = new THREE.Group(), limbs = [];
  const green = metal(0x3fbf6a,0.3,0.35), cream = mat(0xf4efdc), dim = metal(0x3c4650,0.5,0.4), sun = flatMat(0xffe14d), dark = metal(0x0d2a2a,0.1,0.2);
  egg(inner,green,0,4.1,0,1.9,1.9,1.6);
  egg(inner,cream,0,3.9,0.9,1.25,1.25,0.8);
  ring(inner,sun,0,4.05,1.68,0.38,0.09);
  egg(inner,sun,0,4.05,1.68,0.2,0.2,0.06);
  const head = joint(inner,'head',0,5.9,0,V(0,2,0)); limbs.push(head);
  egg(head,cream,0,0.95,0,1.45,1.05,1.2);
  egg(head,dark,0,0.95,0.55,1.1,0.72,0.75);
  [-1,1].forEach(s=>{ egg(head,sun,s*0.42,1.05,1.27,0.19,0.19,0.07); egg(head,green,s*1.42,0.95,0,0.25,0.45,0.45); });
  part(head,new THREE.TorusGeometry(0.28,0.05,8,20,Math.PI*0.7),sun,0,0.82,1.32).rotation.z = Math.PI*1.15;
  stick(head,dim,V(0,1.9,0),V(0,2.5,0),0.08); egg(head,sun,0,2.65,0,0.22,0.22,0.22);
  // wind turbine on its back
  stick(inner,dim,V(0,4.6,-1.4),V(0,6.6,-2.1),0.18);
  const spinner = new THREE.Group(); spinner.position.set(0,6.6,-2.3); inner.add(spinner);
  egg(spinner,sun,0,0,0,0.3,0.3,0.25);
  for(let i=0;i<3;i++){
    const a = i*Math.PI*2/3;
    egg(spinner,cream,-Math.sin(a)*1.25,Math.cos(a)*1.25,0,0.28,1.25,0.08).rotation.z = a;
  }
  [-1,1].forEach(s=>{
    const a = joint(inner,'arm',s*1.9,4.7,0,V(s*1.2,-2.5,0)); limbs.push(a);
    egg(a,dim,0,0,0,0.45,0.45,0.45);
    stick(a,dim,V(0,0,0),V(s*0.9,-1.8,0),0.22);
    egg(a,green,s*1.1,-2.3,0,0.65,0.7,0.65);
    const l = joint(inner,'leg',s*0.85,2.6,0,V(0,-2.5,0),s<0?0:Math.PI); limbs.push(l);
    stick(l,dim,V(0,0,0),V(s*0.1,-1.9,0),0.35);
    egg(l,green,s*0.1,-2.15,0.25,0.75,0.45,1.0);
  });
  return {inner, limbs, mid:4.4, zones:{body:[green], joints:[dim], parts:[cream,sun]}, spinner, turned:0};
}

function nightTiger(){
  // our tiger shape in night colours: deep blue with gold stripes, a star and a scarf
  const art = stripeArt('#2a3f99','#ffc62b'), model = robotTiger(art);
  const scarf = mat(0xd82f7a), gold = flatMat(0xffd53d);
  ring(model.inner,scarf,0,5.9,0.05,0.72,0.3).rotation.x = Math.PI/2;
  part(model.inner,box(0.5,1.3,0.18),scarf,0.55,5.2,1.0).rotation.z = 0.25;
  const star = new THREE.Shape();
  for(let i=0;i<10;i++){
    const r = i%2 ? 0.2 : 0.48, a = i*Math.PI/5;
    i ? star.lineTo(Math.sin(a)*r,Math.cos(a)*r) : star.moveTo(Math.sin(a)*r,Math.cos(a)*r);
  }
  part(model.inner,new THREE.ExtrudeGeometry(star,{depth:0.12,bevelEnabled:false}),gold,-0.15,4.55,1.1);
  model.zones.parts = [scarf,gold,...model.zones.parts];
  return model;
}

function vineHero(){
  const inner = new THREE.Group(), limbs = [];
  const shirt = mat(0xe8f0c8), overall = mat(0x8a5a2b), leaf = mat(0x2f9e44), leaf2 = mat(0x7ccf4a), skin = mat(0xa96f4a), hair = mat(0x4a2a12), bloom = flatMat(0xff6fb5), heart = flatMat(0xffe14d);
  egg(inner,shirt,0,4.3,0,1.05,1.2,0.75);
  egg(inner,overall,0,3.4,0,1.02,0.75,0.78);
  part(inner,rbox(1.1,0.9,0.2,0.08),overall,0,4.05,0.68);
  [-1,1].forEach(s=>{ stick(inner,overall,V(s*0.45,4.4,0.72),V(s*0.65,5.2,0.35),0.11); egg(inner,heart,s*0.45,4.4,0.82,0.12,0.12,0.08); });
  stick(inner,skin,V(0,5.2,0),V(0,5.7,0),0.3);
  // cape of leaves
  for(let row=0;row<4;row++) for(let i=-2;i<=2;i++)
    egg(inner,(row+i)%2?leaf:leaf2,i*(0.42+row*0.09),5.0-row*0.75,-0.85-row*0.14,0.4,0.62,0.12).rotation.z = i*0.12;
  const head = joint(inner,'head',0,5.55,0,V(0,2.4,0)); limbs.push(head);
  egg(head,skin,0,1.3,0,1.35,1.3,1.2);
  egg(head,hair,0,1.75,-0.22,1.45,1.18,1.25);
  for(let i=0;i<7;i++){ const a = i/6*Math.PI; egg(head,hair,Math.cos(a)*1.0,2.35+Math.sin(a)*0.4,0.55,0.38,0.34,0.38); }
  egg(head,leaf2,0.35,3.25,0,0.55,0.16,0.3).rotation.z = 0.5;
  egg(head,leaf,-0.3,3.2,0,0.5,0.16,0.3).rotation.z = -0.6;
  egg(head,bloom,0,3.05,0.15,0.24,0.24,0.24); egg(head,heart,0,3.05,0.38,0.1,0.1,0.08);
  kidFace(head,1.25,1.12);
  kidLimbs(inner,limbs,shirt,skin,leaf,overall,leaf);
  return {inner, limbs, mid:4.3, zones:{body:[shirt], joints:[leaf], parts:[overall,leaf2,hair]}, turned:0};
}

// our own eagle man: a white feathered head, a hooked beak, talons and very big wings
function eagleMan(){
  const inner = new THREE.Group(), body = new THREE.Group(), limbs = [];
  body.position.y = 0.2; inner.add(body);
  const suit = mat(0x1f5fae), white = mat(0xf7f4ea), gold = metal(0xf2b51d,0.35,0.4), beak = mat(0xffb000);
  const brown = mat(0x7a4a24), dark = mat(0x4e2c14), tip = mat(0xf1dfbd), claw = mat(0x3a2a18);
  egg(body,suit,0,4.25,0,1.15,1.4,0.85);
  egg(body,suit,0,3.05,0,0.85,0.55,0.7);
  ring(body,gold,0,3.15,0,0.82,0.12).rotation.x = Math.PI/2;
  [[0,4.5,0.7],[-0.3,4.75,0.45],[0.3,4.75,0.45]].forEach(([x,y,len],i)=>egg(body,gold,x,y-(i?0:0.1),0.84,0.16,len*0.6,0.08).rotation.z = x*2);
  // collar of white feathers
  for(let i=0;i<12;i++){ const a = i/12*Math.PI*2; egg(body,white,Math.sin(a)*0.62,5.35,Math.cos(a)*0.55,0.32,0.45,0.26); }

  const head = joint(body,'head',0,5.55,0,V(0,2.4,0)); limbs.push(head);
  egg(head,white,0,1.15,0,1.2,1.25,1.15);
  for(let i=-2;i<=2;i++) egg(head,white,i*0.3,2.35-Math.abs(i)*0.14,-0.25,0.17,0.6,0.22).rotation.set(-0.5,0,-i*0.28);
  [-1,1].forEach(s=>{
    egg(head,flatMat(0xffd53d),s*0.5,1.35,0.98,0.3,0.32,0.14);
    egg(head,flatMat(0x140b04),s*0.48,1.33,1.11,0.15,0.18,0.06);
    egg(head,flatMat(0xffffff),s*0.42,1.42,1.17,0.055,0.055,0.02);
    egg(head,white,s*0.55,1.77,0.98,0.45,0.13,0.18).rotation.z = s*0.02;
  });
  egg(head,beak,0,0.88,1.22,0.4,0.3,0.55);
  const hook = part(head,new THREE.ConeGeometry(0.24,0.55,16),beak,0,0.68,1.68); hook.rotation.x = Math.PI-0.25;
  egg(head,beak,0,0.52,1.14,0.27,0.13,0.36);

  [-1,1].forEach(s=>{
    const a = joint(body,'arm',s*1.2,4.9,0,V(s*0.8,-2.3,0)); limbs.push(a);
    egg(a,suit,0,0,0,0.5,0.5,0.5);
    stick(a,suit,V(0,0,0),V(s*0.45,-1.1,0),0.36,0.3);
    stick(a,brown,V(s*0.45,-1.1,0),V(s*0.75,-1.9,0.1),0.36,0.28);
    ring(a,gold,s*0.76,-1.95,0.1,0.28,0.08).rotation.x = Math.PI/2;
    egg(a,beak,s*0.85,-2.3,0.1,0.3,0.36,0.28);

    const l = joint(body,'leg',s*0.55,2.8,0,V(s*0.1,-2.8,0),s<0?0:Math.PI); limbs.push(l);
    stick(l,brown,V(0,0,0),V(s*0.08,-1.5,0),0.52,0.34);
    stick(l,beak,V(s*0.08,-1.4,0),V(s*0.1,-2.65,0),0.2);
    [-0.45,0,0.45].forEach(d=>{
      stick(l,beak,V(s*0.1,-2.7,0),V(s*0.1+d,-2.86,0.75-Math.abs(d)*0.4),0.16,0.11);
      egg(l,claw,s*0.1+d,-2.9,0.84-Math.abs(d)*0.4,0.08,0.08,0.18);
    });
    stick(l,beak,V(s*0.1,-2.7,0),V(s*0.1,-2.86,-0.45),0.14,0.1);

    // the big wings: a strong top edge with three layers of feathers
    const w = joint(body,'wing',s*0.55,4.85,-0.75,V(s*4,1.5,0)); w.userData.side = s; limbs.push(w);
    const top = [V(0,0,0),V(s*2.3,1.75,-0.1),V(s*4.5,2.35,-0.2)];
    stick(w,dark,top[0],top[1],0.3,0.24); stick(w,dark,top[1],top[2],0.24,0.14);
    const along = t=>t<0.5 ? top[0].clone().lerp(top[1],t*2) : top[1].clone().lerp(top[2],t*2-1);
    const feather = (m,t,len,ang,wide,z)=>{
      const p = along(t);
      egg(w,m,p.x+s*Math.cos(ang)*len/2,p.y+Math.sin(ang)*len/2,p.z+z,len/2,wide,0.08).rotation.z = s*ang;
    };
    for(let i=0;i<11;i++){
      const t = i/10, ang = -1.75+t*t*1.9, len = 2.3+t*1.7;
      feather(i%2?brown:dark,t,len,ang,0.3,-0.1-i*0.008);
      feather(tip,t,len*0.28,ang,0.17,-0.16-i*0.008);
      w.children[w.children.length-1].position.x += s*Math.cos(ang)*len*0.36;
      w.children[w.children.length-1].position.y += Math.sin(ang)*len*0.36;
      w.children[w.children.length-1].position.z += 0.16;
      feather(brown,t,len*0.55,ang,0.3,0.06);
    }
    for(let i=0;i<9;i++) feather(i%2?tip:white,i/9,0.85,-1.6+i*0.17,0.24,0.14);
  });
  // tail fan
  for(let i=-2;i<=2;i++) egg(body,i%2?white:tip,i*0.34,2.15,-0.95-Math.abs(i)*0.02,0.24,1.0,0.08).rotation.z = i*0.24;
  return {inner, limbs, mid:4.8, zones:{body:[suit], joints:[gold,beak], parts:[brown,dark]}, turned:0};
}

// our own bee: round striped body, big friendly eyes, four see-through wings and a soft little tail tip
function beeFriend(){
  const inner = new THREE.Group(), body = new THREE.Group(), limbs = [];
  body.position.y = 0.6; inner.add(body);
  const yellow = mat(0xffd027), black = mat(0x2b2118), cream = mat(0xfff0c0), pink = mat(0xef8b8b);
  const glass = new THREE.MeshStandardMaterial({color:0xcdf1ff,transparent:true,opacity:0.65,roughness:0.15,side:THREE.DoubleSide});
  egg(body,yellow,0,3.4,0,1.45,1.6,1.3);
  [[3.95,1.38],[3.2,1.45],[2.45,1.17]].forEach(([y,r])=>{ const t = ring(body,black,0,y,0,r,0.17); t.rotation.x = Math.PI/2; t.scale.y = 0.9; });
  part(body,new THREE.ConeGeometry(0.3,0.7,16),black,0,2.0,-1.1).rotation.x = -2.1;
  const head = joint(body,'head',0,4.8,0.15,V(0,2.2,0)); limbs.push(head);
  egg(head,yellow,0,1.15,0,1.35,1.25,1.2);
  [-1,1].forEach(s=>{
    egg(head,flatMat(0xffffff),s*0.5,1.3,1.05,0.36,0.42,0.14);
    egg(head,flatMat(0x2b1a0e),s*0.47,1.27,1.17,0.23,0.29,0.07);
    egg(head,flatMat(0xffffff),s*0.39,1.42,1.24,0.075,0.075,0.02);
    egg(head,pink,s*0.9,0.82,0.86,0.22,0.14,0.1);
    stick(head,black,V(s*0.4,2.2,0.1),V(s*0.85,3.15,0.2),0.07);
    egg(head,black,s*0.88,3.22,0.2,0.22,0.22,0.22);
  });
  part(head,new THREE.TorusGeometry(0.34,0.06,8,20,Math.PI*0.75),flatMat(0x7a2a20),0,0.8,1.16).rotation.z = Math.PI*1.125;
  [-1,1].forEach(s=>{
    const a = joint(body,'arm',s*1.3,3.9,0.3,V(s*0.9,-1.2,0)); limbs.push(a);
    stick(a,black,V(0,0,0),V(s*0.75,-0.95,0.15),0.17);
    egg(a,cream,s*0.85,-1.1,0.18,0.3,0.3,0.28);
    const l = joint(body,'leg',s*0.6,2.1,0,V(s*0.1,-1.5,0),s<0?0:Math.PI); limbs.push(l);
    stick(l,black,V(0,0,0),V(s*0.15,-1.3,0),0.18);
    egg(l,black,s*0.15,-1.45,0.2,0.34,0.24,0.46);
    const w = joint(body,'wing',s*0.7,4.3,-1.05,V(s*3,1,0)); w.userData.side = s; limbs.push(w);
    egg(w,glass,s*1.55,0.9,0,1.8,0.95,0.06).rotation.z = s*0.5;
    egg(w,glass,s*1.15,-0.5,-0.05,1.2,0.65,0.06).rotation.z = -s*0.35;
    stick(w,cream,V(0,0,0),V(s*2.7,1.55,0),0.05,0.02);
  });
  return {inner, limbs, mid:4.3, zones:{body:[yellow], joints:[black], parts:[cream,glass]}, turned:0};
}

// Gold Guard: our own navy and gold armoured hero, with one wide visor and a diamond badge
function goldGuard(){
  const inner = new THREE.Group(), limbs = [];
  const navy = metal(0x24407a,0.55,0.3), deep = metal(0x111a30,0.4,0.4), gold = metal(0xe0b445,0.65,0.3), glow = flatMat(0xffe27a);
  const line = (g,m,a,b,r=0.07)=>stick(g,m,V(...a),V(...b),r);
  egg(inner,navy,0,6.15,0,1.5,1.15,0.85);
  [-1,1].forEach(s=>{
    part(inner,rbox(1.2,0.85,0.35,0.15),navy,s*0.62,6.45,0.7).rotation.z = s*0.12;
    line(inner,gold,[s*1.25,6.95,0.72],[s*0.55,5.9,0.98]); line(inner,gold,[s*0.55,5.9,0.98],[s*0.45,4.75,0.72]);
    line(inner,glow,[s*1.3,6.2,0.55],[s*0.85,4.9,0.55],0.04);
  });
  part(inner,rbox(0.55,0.55,0.18,0.06),gold,0,6.3,0.93).rotation.z = Math.PI/4;
  part(inner,rbox(0.3,0.3,0.14,0.04),glow,0,6.3,1.03).rotation.z = Math.PI/4;
  [[5.35,1.25],[4.9,1.15],[4.45,1.25]].forEach(([y,w])=>part(inner,rbox(w,0.42,1.0,0.14),deep,0,y,0.05));
  egg(inner,navy,0,4.2,0,1.0,0.5,0.75);
  part(inner,rbox(2.0,0.2,1.45,0.08),gold,0,4.5,0);
  stick(inner,deep,V(0,7.0,0),V(0,7.6,0),0.42);
  [-1,1].forEach(s=>line(inner,gold,[s*0.95,7.15,0.35],[0,6.8,0.88],0.09));

  const head = joint(inner,'head',0,7.45,0,V(0,2.2,0)); limbs.push(head);
  egg(head,navy,0,1.05,0,0.85,1.05,0.85);
  egg(head,deep,0,0.62,0.3,0.62,0.55,0.62);
  [-1,0,1].forEach(s=>part(head,rbox(0.55,0.3,0.14,0.07),glow,s*0.42,1.18,0.86-Math.abs(s)*0.14).rotation.y = s*0.5);
  part(head,rbox(0.2,0.55,1.3,0.08),gold,0,1.97,-0.05);
  [-1,1].forEach(s=>{ egg(head,gold,s*0.86,1.05,0,0.12,0.36,0.36); line(head,gold,[s*0.7,1.5,0.5],[s*0.12,1.55,0.86],0.05); });

  [-1,1].forEach(s=>{
    const a = joint(inner,'arm',s*1.75,6.7,0,V(s*0.7,-3.2,0)); limbs.push(a);
    egg(a,navy,0,0.1,0,0.75,0.65,0.75);
    ring(a,gold,s*0.05,-0.15,0,0.68,0.09).rotation.x = Math.PI/2;
    line(a,deep,[s*0.15,-0.3,0],[s*0.4,-1.55,0],0.38);
    egg(a,gold,s*0.42,-1.65,0,0.3,0.3,0.3);
    stick(a,navy,V(s*0.45,-1.75,0),V(s*0.65,-3.0,0.1),0.45,0.36);
    line(a,gold,[s*0.82,-1.9,0.28],[s*0.95,-2.9,0.34]);
    ring(a,gold,s*0.66,-3.02,0.1,0.34,0.08).rotation.x = Math.PI/2;
    egg(a,deep,s*0.72,-3.45,0.12,0.4,0.45,0.42);
    [-0.2,0,0.2].forEach(d=>egg(a,gold,s*0.72+d,-3.5,0.52,0.08,0.11,0.07));

    const l = joint(inner,'leg',s*0.65,4.2,0,V(s*0.35,-4.1,0),s<0?0:Math.PI); limbs.push(l);
    stick(l,navy,V(0,0,0),V(s*0.2,-1.85,0),0.58,0.42);
    line(l,gold,[s*0.35,-0.3,0.48],[s*0.22,-1.6,0.45]);
    egg(l,gold,s*0.2,-2.0,0.12,0.4,0.42,0.42);
    stick(l,navy,V(s*0.21,-2.15,0),V(s*0.35,-3.55,0),0.5,0.34);
    line(l,gold,[s*0.5,-2.4,0.42],[s*0.4,-3.4,0.34]);
    part(l,rbox(0.85,0.65,1.5,0.25),navy,s*0.36,-3.75,0.3);
    part(l,rbox(0.92,0.18,1.58,0.07),gold,s*0.36,-4.1,0.3);
  });
  return {inner, limbs, mid:4.9, zones:{body:[navy], joints:[gold], parts:[deep,glow]}, turned:0};
}

// Dino Bot: a green and silver robot dinosaur with glowing lines, claws and a long tail
function dinoBot(){
  const inner = new THREE.Group(), limbs = [];
  const green = metal(0x5cae66,0.45,0.32), silver = metal(0xc9ced3,0.7,0.3), dim = metal(0x3b4148,0.55,0.4);
  const orange = flatMat(0xff9a2a), white = mat(0xf5f3ea);
  egg(inner,dim,0,6.0,-0.1,1.35,1.4,0.85);
  [-1,1].forEach(s=>{
    part(inner,rbox(1.3,1.15,0.6,0.25),green,s*0.72,6.55,0.65).rotation.z = s*0.18;
    part(inner,rbox(0.7,0.13,0.1,0.04),orange,s*1.05,6.3,0.99).rotation.z = s*0.45;
  });
  const badge = part(inner,new THREE.ConeGeometry(0.45,0.6,3),orange,0,6.45,1.05); badge.rotation.x = Math.PI; badge.scale.z = 0.35;
  [5.65,5.25,4.85,4.45].forEach((y,i)=>part(inner,rbox(1.45-i*0.1,0.34,0.5,0.14),silver,0,y,0.62));
  [-1,1].forEach(s=>{ stick(inner,orange,V(s*0.95,5.7,0.62),V(s*0.75,5.15,0.75),0.06); stick(inner,orange,V(s*0.75,5.15,0.75),V(s*0.8,4.6,0.68),0.06); });
  egg(inner,green,0,4.05,0,1.05,0.6,0.82);
  part(inner,rbox(2.15,0.35,1.55,0.14),green,0,4.45,0);
  [7.2,7.55,7.9].forEach((y,i)=>{ stick(inner,dim,V(0,y-0.2,i*0.08),V(0,y+0.2,i*0.08+0.08),0.45); ring(inner,silver,0,y,i*0.08,0.47,0.07).rotation.x = Math.PI/2; });

  const head = joint(inner,'head',0,7.95,0.2,V(0,2,1)); limbs.push(head);
  egg(head,green,0,0.95,0,0.95,0.85,0.95);
  part(head,rbox(1.25,0.6,1.7,0.28),green,0,0.9,1.0);
  part(head,rbox(0.95,0.28,1.35,0.12),orange,0,0.48,1.0);
  part(head,rbox(1.0,0.24,1.45,0.11),silver,0,0.08,0.85).rotation.x = 0.16;
  for(let i=0;i<5;i++) [-1,1].forEach(s=>{
    part(head,new THREE.ConeGeometry(0.09,0.28,8),white,s*0.52,0.52,0.55+i*0.3).rotation.x = Math.PI;
    part(head,new THREE.ConeGeometry(0.08,0.22,8),white,s*0.42,0.28-i*0.03,0.5+i*0.29);
  });
  [-1,1].forEach(s=>{
    egg(head,orange,s*0.66,1.35,0.66,0.22,0.19,0.3).rotation.y = s*0.4;
    egg(head,flatMat(0x3a1600),s*0.82,1.34,0.8,0.08,0.11,0.1);
    part(head,rbox(0.4,0.2,0.85,0.08),green,s*0.6,1.66,0.55).rotation.z = -s*0.35;
    egg(head,dim,s*0.28,1.18,1.84,0.12,0.09,0.1);
    ring(head,orange,s*0.93,0.85,-0.1,0.24,0.06).rotation.y = Math.PI/2;
  });
  for(let i=0;i<3;i++) part(head,new THREE.ConeGeometry(0.16,0.45,4),silver,0,1.82-i*0.16,-0.15-i*0.35).rotation.x = -0.5-i*0.3;

  [-1,1].forEach(s=>{
    const a = joint(inner,'arm',s*1.9,6.8,0,V(s*0.8,-3.3,0)); limbs.push(a);
    part(a,rbox(1.25,1.0,1.35,0.4),green,s*0.15,0.15,0);
    ring(a,silver,s*0.2,0,0.7,0.27,0.09);
    stick(a,silver,V(s*0.25,-0.3,0),V(s*0.5,-1.55,0),0.4,0.34);
    egg(a,dim,s*0.52,-1.65,0,0.38,0.38,0.38);
    part(a,rbox(0.9,1.45,0.95,0.3),green,s*0.7,-2.45,0.05).rotation.z = s*0.14;
    part(a,rbox(0.13,0.8,0.12,0.05),orange,s*0.78,-2.45,0.56).rotation.z = s*0.14;
    egg(a,dim,s*0.82,-3.4,0.1,0.38,0.34,0.38);
    [-0.24,0,0.24].forEach(d=>part(a,new THREE.ConeGeometry(0.11,0.55,10),silver,s*0.84+d,-3.82,0.32).rotation.x = Math.PI-0.35);

    const l = joint(inner,'leg',s*0.75,4.0,0,V(s*0.4,-3.9,0),s<0?0:Math.PI); limbs.push(l);
    egg(l,dim,0,0,0,0.5,0.5,0.5);
    stick(l,green,V(0,0,0),V(s*0.25,-1.7,0.1),0.62,0.45);
    part(l,rbox(0.62,1.25,0.3,0.14),silver,s*0.14,-0.85,0.55).rotation.z = s*0.14;
    egg(l,silver,s*0.27,-1.85,0.25,0.45,0.5,0.42);
    stick(l,green,V(s*0.27,-2.05,0),V(s*0.4,-3.45,0),0.46,0.56);
    stick(l,orange,V(s*0.5,-2.3,0.5),V(s*0.42,-3.0,0.55),0.06);
    part(l,rbox(1.15,0.5,1.35,0.2),green,s*0.42,-3.6,0.3);
    [-0.36,0,0.36].forEach(d=>part(l,new THREE.ConeGeometry(0.18,0.75,10),silver,s*0.42+d,-3.78,1.2).rotation.x = Math.PI/2+0.15);
  });
  const tail = joint(inner,'tail',0,3.9,-0.7,V(-3,-1.5,-1.5)); limbs.push(tail);
  const path = [V(0,0,0),V(-0.7,-0.75,-0.9),V(-1.65,-1.35,-1.35),V(-2.7,-1.55,-1.5),V(-3.7,-1.15,-1.45),V(-4.35,-0.5,-1.35)];
  for(let i=0;i<5;i++){
    stick(tail,i%2?silver:green,path[i],path[i+1],0.55-i*0.1,0.47-i*0.1);
    egg(tail,dim,path[i+1].x,path[i+1].y,path[i+1].z,0.46-i*0.09,0.46-i*0.09,0.46-i*0.09);
    egg(tail,orange,path[i+1].x,path[i+1].y+0.42-i*0.08,path[i+1].z,0.12,0.1,0.12);
  }
  return {inner, limbs, mid:4.9, zones:{body:[green], joints:[dim], parts:[silver,orange]}, turned:-0.45};
}

// Kitty: a soft ginger kitten with a white tummy, pink nose and a long curly tail
function kitty(){
  const inner = new THREE.Group(), limbs = [];
  const fur = mat(0xf59a3c), dark = mat(0xc76a1e), white = mat(0xfff6e8), pink = mat(0xf28b9b), bell = metal(0xf2b51d,0.5,0.3);
  egg(inner,fur,0,2.6,-0.5,1.25,1.2,1.85);
  egg(inner,white,0,2.25,0.45,0.95,0.95,0.95);
  [-1.35,-0.6,0.15].forEach(z=>ring(inner,dark,0,2.65,z,1.17-Math.abs(z+0.5)*0.12,0.09));
  const head = joint(inner,'head',0,3.5,0.95,V(0,2.4,0)); limbs.push(head);
  egg(head,fur,0,1.15,0.15,1.6,1.4,1.3);
  egg(head,white,0,0.7,1.05,0.82,0.55,0.5);
  [-1,1].forEach(s=>{
    egg(head,flatMat(0xffffff),s*0.58,1.38,1.25,0.36,0.42,0.14);
    egg(head,flatMat(0x2e7d32),s*0.56,1.36,1.37,0.25,0.31,0.07);
    egg(head,flatMat(0x0d0a05),s*0.55,1.35,1.43,0.12,0.24,0.04);
    egg(head,flatMat(0xffffff),s*0.49,1.5,1.47,0.07,0.07,0.02);
    part(head,new THREE.ConeGeometry(0.6,1.15,20),fur,s*0.98,2.45,0.05).rotation.z = -s*0.38;
    part(head,new THREE.ConeGeometry(0.33,0.7,20),pink,s*0.96,2.38,0.34).rotation.z = -s*0.38;
    [0.82,0.62].forEach((y,i)=>stick(head,white,V(s*0.5,y,1.45),V(s*1.85,y+0.2-i*0.35,1.15),0.022));
  });
  [-0.3,0,0.3].forEach(x=>stick(head,dark,V(x,2.5,0.55),V(x*0.7,1.95,1.3),0.09,0.03));
  egg(head,pink,0,0.93,1.55,0.17,0.12,0.1);
  [-1,1].forEach(s=>part(head,new THREE.TorusGeometry(0.19,0.04,8,16,Math.PI),flatMat(0x7a2a20),s*0.19,0.7,1.54).rotation.z = Math.PI);
  ring(inner,mat(0xe0314b),0,3.55,0.95,0.8,0.14).rotation.x = Math.PI/2;
  egg(inner,bell,0,3.2,1.72,0.27,0.27,0.27);
  [[-1,1,0],[1,1,Math.PI],[-1,-1,Math.PI],[1,-1,0]].forEach(([s,f,phase])=>{
    const l = joint(inner,'leg',s*0.75,2.0,f>0?0.55:-1.5,V(0,-1.9,0.2),phase); limbs.push(l);
    egg(l,fur,s*0.05,-0.15,0,0.52,0.7,0.6);
    stick(l,fur,V(s*0.05,-0.4,0),V(s*0.1,-1.6,0.1),0.36,0.34);
    egg(l,white,s*0.1,-1.72,0.35,0.45,0.3,0.6);
  });
  const tail = joint(inner,'tail',0,3.0,-2.1,V(0,2.6,-0.5)); limbs.push(tail);
  const path = [V(0,0,0),V(0,0.55,-0.7),V(0,1.45,-0.95),V(0,2.3,-0.7),V(0,2.65,-0.05)];
  for(let i=0;i<4;i++){
    stick(tail,i%2?dark:fur,path[i],path[i+1],0.3,0.3);
    egg(tail,i===3?white:(i%2?fur:dark),path[i+1].x,path[i+1].y,path[i+1].z,0.31,0.31,0.31);
  }
  return {inner, limbs, mid:3.2, zones:{body:[fur], joints:[dark], parts:[white,pink]}, turned:-0.6};
}

const FRIENDS = {tin:tinRobot, tan:bigRobot, cat:robotCat, tiger:robotTiger, sky:skySana, bolt:boltBot, night:nightTiger, vine:vineHero, eagle:eagleMan, bee:beeFriend, guard:goldGuard, dino:dinoBot, kitty, ...DinoFriends, ...RoverFriends, ...BirdFriends.models};
