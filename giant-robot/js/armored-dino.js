// Age 3's upright dinosaur robot. Each moving part uses the Super Robots joint rig.
function armoredDino() {
  const inner = new THREE.Group(), limbs = [];
  const jade = metal(0x215738,0.70,0.27);
  const lightJade = metal(0x3d8658,0.68,0.27);
  const deepJade = metal(0x193a35,0.69,0.34);
  const silver = metal(0xb4c3c4,0.73,0.28);
  const graphite = metal(0x252c31,0.48,0.46);
  const steel = metal(0x526169,0.62,0.31);
  const amber = new THREE.MeshStandardMaterial({
    color:0xf88328,emissive:0xe44807,emissiveIntensity:0.68,roughness:0.31
  });
  const ivory = metal(0xebdcba,0.22,0.38);
  const shape = points => {
    const outline = new THREE.Shape();
    outline.moveTo(...points[0]);
    for (const point of points.slice(1)) outline.lineTo(...point);
    outline.closePath();
    return outline;
  };
  function plate(parent,material,points,depth,x,y,z,bevel=0.09) {
    const geometry = new THREE.ExtrudeGeometry(shape(points),{
      depth, steps:1, bevelSize:bevel, bevelThickness:bevel, bevelSegments:3, curveSegments:2
    });
    geometry.translate(0,0,-depth/2);
    return part(parent,geometry,material,x,y,z);
  }
  const mirror = (points,side)=>points.map(([x,y])=>[side*x,y]);
  const seam = (parent,material,a,b,r=0.04)=>stick(parent,material,V(...a),V(...b),r);
  function hub(parent,x,y,z,r,side=false) {
    const cap = ring(parent,silver,x,y,z,r,Math.min(0.1,r*0.22));
    const light = ring(parent,amber,x,y,z,r*0.61,0.036);
    if (side) cap.rotation.y = light.rotation.y = Math.PI/2;
    egg(parent,steel,x,y,z,side?0.08:r*0.50,r*0.48,side?r*0.50:0.08);
  }

  egg(inner,graphite,0,6.13,0,1.78,1.87,0.88);
  egg(inner,deepJade,0,7.02,-0.38,1.93,1.12,0.95);
  plate(inner,deepJade,[[-0.68,0.85],[0.68,0.85],[0.94,0.35],[0.62,-0.69],[0,-0.83],[-0.62,-0.69],[-0.94,0.35]],1.07,0,4.4,0.03,0.16);
  for (let row=0;row<3;row++) {
    const width = 0.90-row*0.12;
    plate(inner,silver,[[-width,0.16],[width,0.16],[width*0.83,-0.22],[width*0.47,-0.36],[-width*0.47,-0.36],[-width*0.83,-0.22]],
      0.24,0,6.32-row*0.54,0.77,0.063);
  }
  for (const side of [-1,1]) {
    plate(inner,lightJade,mirror([[0.15,0.11],[0.48,0.78],[1.28,0.91],[1.80,0.55],[1.75,-0.10],[1.14,-0.57],[0.46,-0.55]],side),
      0.63,0,7.05,0.71,0.14);
    plate(inner,jade,mirror([[0.18,-0.13],[0.57,-0.58],[1.17,-0.54],[1.58,-0.20],[1.50,-0.73],[1.09,-1.02],[0.46,-0.93]],side),
      0.35,0,7.11,0.67,0.065);
    seam(inner,amber,[side*1.1,6.66,1.02],[side*1.52,6.93,1.02],0.052);
    seam(inner,amber,[side*0.92,5.95,0.81],[side*0.65,5.45,0.79],0.042);
    for (const [x,y,z] of [[0.51,7.48,1.13],[1.14,7.64,1.12],[1.57,7.38,1.10],[0.65,6.37,0.95]]) {
      egg(inner,steel,side*x,y,z,0.060,0.060,0.045);
    }
    plate(inner,jade,mirror([[0.32,0.30],[0.93,0.56],[1.23,0.18],[1.12,-0.45],[0.51,-0.59]],side),
      0.3,0,4.66,0.59,0.1);
  }
  plate(inner,jade,[[-0.39,0.41],[0.39,0.41],[0.50,-0.19],[0.24,-0.53],[-0.24,-0.53],[-0.50,-0.19]],0.32,0,4.32,0.69);
  const coreShield = [[0,0.40],[0.35,0.20],[0.27,-0.19],[0,-0.38],[-0.27,-0.19],[-0.35,0.20]];
  plate(inner,graphite,coreShield.map(([x,y])=>[x*1.34,y*1.32]),0.18,0,7.23,1.02,0.06);
  plate(inner,silver,coreShield,0.18,0,7.23,1.15,0.055);
  plate(inner,amber,coreShield.map(([x,y])=>[x*0.65,y*0.66]),0.045,0,7.23,1.265,0.02);
  stick(inner,graphite,V(0,7.75,-0.20),V(0,8.95,0.05),0.56,0.50);
  for (let i=0;i<4;i++) {
    part(inner,new THREE.CylinderGeometry(0.58-i*0.02,0.62-i*0.02,0.13,16),i%2?steel:deepJade,0,7.99+i*0.235,-0.10+i*0.03);
  }
  for (const s of [-1,1]) seam(inner,silver,[s*0.40,7.73,0.10],[s*0.52,8.89,0.23],0.074);

  const head = joint(inner,'head',0,8.78,0.04,V(0,1.23,1.91)); limbs.push(head);
  // Side profiles meet a shaped snout and leave a clear, open line between the jaws.
  function profile(material,outline,width,x=0,bevel=0.10) {
    const p = plate(head,material,outline.map(([z,y])=>[-z,y]),width,x,0,0,bevel);
    p.rotation.y = Math.PI/2;
  }
  profile(jade,[[-0.86,0.69],[-0.91,1.38],[-0.53,1.95],[0.23,2.17],[0.76,1.99],[1.63,1.67],[2.03,1.29],[2.14,0.93],[1.89,0.73],[0.68,0.73],[0.21,0.53]],1.34,0,0.15);
  profile(graphite,[[-0.44,0.70],[0.29,0.70],[2.03,0.86],[2.08,0.46],[1.37,0.27],[0.27,0.22],[-0.50,0.32]],1.09,0,0.07);
  profile(steel,[[-0.66,0.66],[0.20,0.48],[0.54,0.28],[1.94,0.49],[2.08,0.30],[1.89,0.11],[0.54,-0.06],[-0.14,0.08],[-0.57,0.32]],1.30,0,0.11);
  profile(silver,[[0.19,0.39],[0.55,0.20],[1.92,0.40],[1.81,0.21],[0.54,0.02],[0.14,0.14]],1.50,0,0.05);
  profile(lightJade,[[-0.73,1.55],[-0.40,1.92],[0.31,2.10],[0.74,1.91],[0.38,1.77],[-0.37,1.72]],1.25,0,0.07);
  for (const side of [-1,1]) {
    const nostril = egg(head,graphite,side*0.30,1.14,2.14,0.12,0.077,0.06);
    nostril.rotation.z = side*0.25;
    for (const spread of [0.19,0.44]) {
      part(head,new THREE.ConeGeometry(0.09,0.24,8),ivory,side*spread,0.62,2.015).rotation.x = Math.PI;
    }
    profile(steel,[[-0.70,1.45],[-0.48,1.63],[0.24,1.59],[0.74,1.35],[0.54,1.07],[-0.22,1.11]],0.13,side*0.73,0.05);
    profile(graphite,[[-0.24,1.46],[0.29,1.53],[0.60,1.39],[0.42,1.20],[-0.13,1.22]],0.09,side*0.83,0.032);
    profile(amber,[[-0.17,1.42],[0.27,1.45],[0.48,1.36],[0.33,1.28],[-0.08,1.29]],0.055,side*0.89,0.022);
    profile(lightJade,[[0.65,1.65],[1.39,1.52],[1.91,1.29],[2.00,0.98],[1.32,1.04],[0.78,1.25]],0.16,side*0.71,0.065);
    hub(head,side*0.81,0.91,-0.50,0.30,true);
    egg(head,graphite,side*0.78,1.19,1.76,0.05,0.082,0.120);
    seam(head,deepJade,[side*0.83,1.58,0.92],[side*0.81,1.33,1.40],0.033);
    seam(head,amber,[side*0.66,0.54,0.72],[side*0.68,0.66,1.88],0.045);
    for (let i=0;i<6;i++) {
      const z = 0.69+i*0.21;
      part(head,new THREE.ConeGeometry(0.086,0.24-i*0.009,8),ivory,side*0.71,0.64+i*0.021,z).rotation.x = Math.PI;
      part(head,new THREE.ConeGeometry(0.075,0.18,8),ivory,side*0.68,0.42+i*0.027,z);
    }
  }

  for (const side of [-1,1]) {
    const arm = joint(inner,'arm',side*1.95,7.50,0,V(side*0.83,-3.48,0.16)); limbs.push(arm);
    stick(arm,graphite,V(0,0,0),V(side*0.30,-1.66,0),0.52,0.42);
    egg(arm,deepJade,side*0.20,-0.02,0,0.77,0.73,0.73);
    plate(arm,lightJade,mirror([[-0.49,0.18],[-0.24,0.58],[0.34,0.70],[0.76,0.44],[0.91,0.04],[0.66,-0.46],[0.03,-0.52]],side),
      0.41,0,0.11,0.31,0.14);
    hub(arm,side*0.39,-0.22,0.64,0.27);
    seam(arm,steel,[side*0.13,0.57,0.60],[side*0.61,0.37,0.62],0.035);
    seam(arm,amber,[side*0.18,0.48,0.63],[side*0.51,0.33,0.63],0.050);
    stick(arm,silver,V(side*0.21,-0.64,0.14),V(side*0.35,-1.53,0.08),0.36,0.31);
    egg(arm,graphite,side*0.40,-1.79,0.10,0.39,0.34,0.39);
    plate(arm,jade,mirror([[-0.17,0.55],[0.30,0.77],[0.57,0.55],[0.52,-0.44],[0.31,-0.74],[-0.05,-0.55],[-0.22,-0.08]],side),
      0.56,side*0.38,-2.40,0.17,0.105);
    seam(arm,amber,[side*0.73,-2.06,0.55],[side*0.59,-2.80,0.53],0.046);
    egg(arm,graphite,side*0.77,-3.26,0.14,0.38,0.44,0.35);
    part(arm,rbox(0.47,0.55,0.27,0.105),jade,side*0.80,-3.30,0.39);
    for (const x of [-0.21,0,0.21]) {
      const knuckle = side*0.78+x;
      seam(arm,silver,[knuckle,-3.34,0.48],[knuckle,-3.64,0.55],0.096);
      seam(arm,steel,[knuckle,-3.64,0.55],[knuckle,-3.76,0.39],0.087);
    }
    seam(arm,silver,[side*0.47,-3.25,0.31],[side*0.40,-3.54,0.45],0.105);

    const leg = joint(inner,'leg',side*0.84,4.28,0,V(side*0.37,-4.12,0.64),side<0?0:Math.PI); limbs.push(leg);
    stick(leg,graphite,V(0,0,0),V(side*0.16,-1.97,0),0.63,0.43);
    plate(leg,jade,mirror([[-0.51,0.24],[-0.27,0.64],[0.31,0.64],[0.62,0.29],[0.63,-0.93],[0.30,-1.63],[-0.17,-1.55],[-0.48,-1.14]],side),
      0.71,0,-0.45,0.26,0.135);
    plate(leg,silver,mirror([[-0.34,0.38],[-0.02,0.58],[0.32,0.34],[0.36,-0.36],[0.15,-0.80],[-0.17,-0.64]],side),
      0.17,side*0.02,-0.75,0.70,0.085);
    hub(leg,side*0.47,-0.16,0.57,0.23);
    seam(leg,steel,[side*0.18,-0.54,0.81],[side*0.21,-1.15,0.81],0.035);
    egg(leg,graphite,side*0.20,-2.05,0.10,0.47,0.43,0.46);
    plate(leg,silver,mirror([[-0.31,0.27],[0.23,0.35],[0.51,0.11],[0.40,-0.29],[0.02,-0.51],[-0.32,-0.34]],side),
      0.25,side*0.10,-2.07,0.50,0.08);
    stick(leg,steel,V(side*0.20,-2.30,0.03),V(side*0.37,-3.85,0),0.37,0.40);
    plate(leg,deepJade,mirror([[-0.31,0.61],[0.35,0.77],[0.59,0.36],[0.48,-0.47],[0.26,-0.85],[-0.28,-0.74],[-0.44,-0.19]],side),
      0.64,side*0.19,-3.07,0.22,0.13);
    seam(leg,amber,[side*0.54,-2.70,0.66],[side*0.65,-3.03,0.66],0.049);
    seam(leg,amber,[side*0.65,-3.03,0.66],[side*0.43,-3.55,0.66],0.049);
    hub(leg,side*0.52,-3.59,0.46,0.20);
    part(leg,rbox(1.16,0.44,1.22,0.16),jade,side*0.38,-3.97,0.32);
    for (const [i,x] of [-0.34,0,0.34].entries()) {
      const toe = side*0.38+x;
      const reach = i===1 ? 1.43 : 1.30;
      stick(leg,silver,V(toe,-4.01,0.79),V(toe,-4.12,reach),0.178,0.10);
      stick(leg,steel,V(toe,-4.12,reach-0.08),V(toe,-4.20,reach+0.14),0.102,0.025);
    }
  }

  const tail = joint(inner,'tail',0,4.47,-0.58,V(-3.35,-1.98,-2.48)); limbs.push(tail);
  const tailLine = [V(0,0,0),V(-0.31,-0.59,-0.56),V(-0.78,-1.17,-1.13),
    V(-1.46,-1.68,-1.68),V(-2.18,-1.95,-2.20),V(-2.93,-1.97,-2.62),
    V(-3.60,-1.76,-2.80),V(-4.05,-1.49,-2.95)];
  for (let i=0;i<tailLine.length-1;i++) {
    const a=tailLine[i], b=tailLine[i+1], width=0.54-i*0.072;
    stick(tail,graphite,a,b,width,width*0.84);
    const start=a.clone().lerp(b,0.07), end=a.clone().lerp(b,0.90);
    stick(tail,i%2?jade:lightJade,start,end,width*1.06,Math.max(0.036,width*0.60));
    if (i<5) {
      const tile=a.clone().lerp(b,0.44);
      egg(tail,amber,tile.x-width*0.20,tile.y+width*0.79,tile.z,0.14,0.048,0.10);
    }
  }

  return {inner,limbs,mid:5.4,zones:{body:[jade,lightJade,deepJade],joints:[graphite,steel],parts:[silver,amber]},turned:0.48};
}
