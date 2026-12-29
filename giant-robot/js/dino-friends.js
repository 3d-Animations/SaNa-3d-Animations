// Settle the Age 3 models into a relaxed knee bend without lifting the feet.
function settleDinoStance(rig,limbs) {
  rig.updateMatrixWorld(true);
  const point = new THREE.Vector3();
  let longestLeg = 0;
  for (const joint of limbs) {
    if (joint.userData.limb==='leg') {
      longestLeg = Math.max(longestLeg,point.setFromMatrixPosition(joint.matrixWorld).y);
    }
  }
  // Measure the rig at its standing scale. The textured Dino Bot uses
  // smaller model units than the other friends.
  const extraBend = 0.28*THREE.MathUtils.smoothstep(longestLeg,3.0,3.55);
  for (const joint of limbs) {
    const kind = joint.userData.limb;
    if (kind==='leg' || kind==='knee') {
      // Match the extra hip and knee angles so the resting feet keep their pitch.
      joint.userData.restPitch = kind==='leg' ? -0.15-extraBend : 0.29+extraBend;
      joint.rotation.x = joint.userData.restPitch;
    }
  }
  rig.updateMatrixWorld(true);
  let lowest = Infinity;
  rig.traverse(node=>{
    if (!node.isMesh) return;
    const positions = node.geometry.attributes.position;
    for (let i=0;i<positions.count;i++) {
      point.fromBufferAttribute(positions,i);
      if (node.isSkinnedMesh) node.boneTransform(i,point);
      lowest = Math.min(lowest,point.applyMatrix4(node.matrixWorld).y);
    }
  });
  rig.position.y -= lowest;
  return lowest;
}

// Super Robots Age 3 dinosaurs share the playroom joint and colour controls.
const DinoFriends = (() => {
  let sphere;
  const painted = color => new THREE.MeshPhysicalMaterial({
    color, metalness:0.38, roughness:0.32, clearcoat:0.63, clearcoatRoughness:0.23
  });
  const alloy = color => metal(color,0.73,0.31);

  function oval(parent,material,x,y,z,rx,ry,rz) {
    sphere ??= new THREE.SphereGeometry(1,24,18);
    const mesh = part(parent,sphere,material,x,y,z);
    mesh.scale.set(rx,ry,rz);
    return mesh;
  }

  function sleeve(parent,material,from,to,wide,narrow,depth=1) {
    const shape = [
      [0,0],[wide*0.82,0],[wide*0.98,0.10],[wide,0.23],
      [(wide+narrow)/2,0.55],[narrow,0.83],[narrow*0.82,1],[0,1]
    ].map(([x,y])=>new THREE.Vector2(x,y));
    const axis = to.clone().sub(from);
    const mesh = part(parent,new THREE.LatheGeometry(shape,24),material,...from.toArray());
    mesh.quaternion.setFromUnitVectors(V(0,1,0),axis.clone().normalize());
    mesh.scale.set(1,axis.length(),depth);
    return mesh;
  }

  function collar(parent,material,center,axis,radius,width) {
    const mesh = ring(parent,material,...center.toArray(),radius,width);
    mesh.quaternion.setFromUnitVectors(V(0,0,1),axis);
    return mesh;
  }

  function hardware(parent,metalwork,accent,x,y,z,side,radius) {
    const normal = V(side,0,0), center = V(x,y,z);
    oval(parent,metalwork,x,y,z,radius*0.28,radius,radius);
    collar(parent,accent,center.clone().addScaledVector(normal,radius*0.29),normal,radius*0.66,radius*0.095);
    oval(parent,metalwork,x+side*radius*0.32,y,z,radius*0.09,radius*0.24,radius*0.24);
  }

  function legs(parent,limbs,finish,{frontY,backY,frontZ,backZ,spread,width,foot}) {
    for (const front of [true,false]) for (const side of [-1,1]) {
      const height = front ? frontY : backY;
      const z = front ? frontZ : backZ;
      const phase = (front === (side<0)) ? 0 : Math.PI;
      const leg = joint(parent,'leg',side*spread,height,z,V(0,-height,foot),phase);
      limbs.push(leg);
      const ankle = width*0.79, kneeY = -height*0.49, kneeZ = front ? 0.10 : -0.27;
      oval(leg,finish.joint,0,0,0,width*0.99,width*0.99,width*1.04);
      hardware(leg,finish.joint,finish.trim,side*width*0.88,-0.01,0,side,width*0.67);
      sleeve(leg,finish.shell,V(0,-0.14,0),V(0,kneeY,kneeZ),width,width*0.68,0.98);
      const knee = joint(leg,'knee',0,kneeY,kneeZ,V(0,-height*0.51,foot-kneeZ));
      knee.userData.hinge = true;
      limbs.push(knee);
      oval(knee,finish.joint,0,0,0,width*0.71,width*0.67,width*0.71);
      hardware(knee,finish.joint,finish.trim,side*width*0.64,0,0,side,width*0.48);
      sleeve(knee,finish.shell,V(0,-0.09,0),V(0,0.33-height*0.51,foot-kneeZ),width*0.68,ankle,1.04);
      const soleY = 0.24-height*0.51, soleZ = foot-kneeZ+0.07;
      oval(knee,finish.joint,0,soleY-0.07,soleZ,width*1.01,0.17,width*1.04);
      oval(knee,finish.shell,0,soleY+0.028,soleZ,width*1.02,0.24,width*1.04);
      for (const toe of [-1,0,1]) {
        oval(knee,finish.trim,toe*width*0.56,soleY-0.035,soleZ+width*(toe===0 ? 0.87 : 0.77),width*0.21,0.12,width*0.37);
      }
    }
  }

  function face(parent,finish,{width,height,depth,beak}) {
    const ivory = alloy(0xf7dfba), glass = flatMat(0x122530), lamp = flatMat(finish.light);
    oval(parent,finish.joint,0,0,depth*0.09,width*0.92,height*0.92,depth*0.88);
    oval(parent,finish.shell,0,height*0.14,depth*0.03,width,height,depth*0.91);
    oval(parent,finish.trim,0,-height*0.30,depth*0.60,width*0.76,height*0.49,depth*0.67);
    oval(parent,beak ? finish.trim : finish.shell,0,height*0.01,depth*0.82,width*0.80,height*0.49,depth*0.66);
    oval(parent,finish.joint,0,-height*0.175,depth*1.30,width*0.48,height*0.055,depth*0.09);
    for (const side of [-1,1]) {
      const eye = new THREE.Group();
      parent.add(eye);
      eye.position.set(side*width*(beak ? 0.97 : 0.73),height*0.34,depth*(beak ? 0.70 : 0.54));
      eye.rotation.y = side*0.87;
      oval(eye,finish.trim,0,0,0,width*0.36,height*0.40,width*0.16);
      oval(eye,glass,0,0,width*0.105,width*0.27,height*0.30,width*0.11);
      oval(eye,lamp,0,0,width*0.18,width*0.17,height*0.22,width*0.045);
      oval(eye,glass,width*0.028,-height*0.023,width*0.21,width*0.08,height*0.14,width*0.025);
      oval(eye,ivory,-width*0.045,height*0.084,width*0.23,width*0.05,height*0.055,width*0.014);
      oval(parent,finish.joint,side*width*0.35,height*0.16,depth*1.33,width*0.085,height*0.071,width*0.045);
      hardware(parent,finish.joint,finish.trim,side*width*0.87,-height*0.14,-depth*0.30,side,width*0.24);
    }
  }

  function neck(parent,limbs,finish) {
    const swivel = joint(parent,'neck',0,3.86,2.05,V(0,4.66,1.70));
    swivel.userData.tiltRange = 0.37;
    limbs.push(swivel);
    const points = [[0,0,0],[0,1.22,0.56],[0,2.43,1.04],[0,3.59,1.42],[0,4.62,1.71]].map(p=>V(...p));
    const radii = [1.03,0.86,0.72,0.58,0.47];
    points.slice(1).forEach((end,i)=>{
      const start = points[i], axis = end.clone().sub(start).normalize();
      const segmentStart = start.clone().addScaledVector(axis,0.10);
      oval(swivel,finish.joint,...start.toArray(),radii[i]*0.88,radii[i]*0.82,radii[i]*0.89);
      sleeve(swivel,finish.shell,segmentStart,end.clone().addScaledVector(axis,-0.16),radii[i],radii[i+1]*0.98,0.90);
      collar(swivel,finish.trim,end.clone().addScaledVector(axis,-0.22),axis,radii[i+1]*0.99,0.075);
      for (const side of [-1,1]) {
        const p = start.clone().lerp(end,0.56);
        const x = side*(radii[i]*0.83);
        oval(swivel,finish.trim,x,p.y,p.z+0.10,0.10,0.17,0.27).rotation.x = 0.3;
      }
    });
    const head = joint(swivel,'head',0,4.58,1.70,V(0,0.29,1.05));
    oval(swivel,finish.joint,0,4.60,1.7,0.46,0.47,0.44);
    face(head,finish,{width:0.73,height:0.65,depth:0.86,beak:false});
    oval(head,finish.trim,0,0.60,-0.05,0.37,0.16,0.46);
    head.userData.tiltRange = 0.62;
    limbs.push(head);
  }

  function tail(parent,limbs,finish,start,path,radii,club) {
    const pivot = joint(parent,'tail',...start,V(...path.at(-1)));
    pivot.userData.tiltRange = 0.65;
    limbs.push(pivot);
    for(let i=0;i<path.length-1;i++) {
      const a = V(...path[i]), b = V(...path[i+1]), axis = b.clone().sub(a).normalize();
      oval(pivot,finish.joint,...a.toArray(),radii[i]*0.88,radii[i]*0.83,radii[i]*0.87);
      sleeve(pivot,finish.shell,a.clone().addScaledVector(axis,0.05),b,radii[i],radii[i+1],0.92);
      if (i<path.length-2) collar(pivot,finish.trim,b,axis,radii[i+1]*0.86,0.052);
    }
    const [x,y,z] = path.at(-1);
    if (club) {
      oval(pivot,finish.trim,x,y,z,0.83,0.53,0.67);
      for (const side of [-1,1]) {
        oval(pivot,finish.shell,x+side*0.42,y+0.06,z,0.50,0.42,0.63);
        oval(pivot,finish.trim,x+side*0.63,y+0.12,z-0.17,0.30,0.29,0.36);
      }
    } else {
      oval(pivot,finish.trim,x,y,z,0.13,0.15,0.23);
    }
  }

  function flexLegs() {
    for (const knee of this.limbs.filter(l=>l.userData.limb==='knee')) {
      const lift = knee.parent.userData.restPitch-knee.parent.rotation.x;
      knee.rotation.x = knee.userData.restPitch+Math.max(0,lift)*0.85;
    }
  }

  function longNeck() {
    const inner = new THREE.Group(), limbs = [];
    const finish = {shell:painted(0x169698),joint:alloy(0x334d57),trim:alloy(0xd6a34c),light:0xffe086};
    const {shell,joint:jointMetal,trim} = finish;
    oval(inner,jointMetal,0,3.60,-0.22,1.64,1.35,3.03);
    oval(inner,shell,0,4.05,0.12,1.62,1.23,2.88).rotation.x = -0.14;
    oval(inner,trim,0,3.17,1.46,1.42,0.77,1.68);
    oval(inner,shell,0,4.19,-1.89,1.50,0.93,1.41);
    for (const side of [-1,1]) {
      const main = oval(inner,shell,side*1.14,3.92,0.15,0.53,0.93,2.14);
      main.rotation.z = -side*0.19;
      for (let i=0;i<5;i++) {
        const z = 1.39-i*0.66;
        const inset = oval(inner,trim,side*(1.64-i*0.018),3.93-i*0.09,z,0.108,0.13,0.24);
        inset.rotation.x = -0.24;
      }
      hardware(inner,jointMetal,trim,side*1.41,4.04,1.65,side,0.38);
    }
    legs(inner,limbs,finish,{frontY:3.55,backY:2.97,frontZ:1.78,backZ:-2.09,spread:1.05,width:0.60,foot:0.27});
    neck(inner,limbs,finish);
    tail(inner,limbs,finish,[0,3.71,-2.52],[[0,0,0],[0,-0.08,-1.08],[-0.24,-0.26,-2.16],[-0.61,-0.25,-3.19],[-0.94,0.10,-4.08]],[0.84,0.63,0.46,0.27,0.13],false);
    return {inner,limbs,mid:4.45,turned:0.94,flex:flexLegs,zones:{body:[shell],joints:[jointMetal],parts:[trim]}};
  }

  function clubTail() {
    const inner = new THREE.Group(), limbs = [];
    const finish = {shell:painted(0x8453ab),joint:alloy(0x432e54),trim:alloy(0xcf854f),light:0xffd494};
    const {shell,joint:jointMetal,trim} = finish;
    const armor = painted(0xa171ca);
    oval(inner,jointMetal,0,2.67,-0.16,1.82,1.17,2.75);
    oval(inner,shell,0,3.10,-0.34,2.05,1.38,3.16);
    oval(inner,trim,0,2.64,1.56,1.49,0.67,1.37);
    oval(inner,armor,0,3.77,-0.38,1.78,0.92,2.77);
    for (let row=0;row<5;row++) {
      const z = 1.64-row*0.97, size = row===0||row===4 ? 0.80 : 1;
      const arch = Math.sin((row+0.65)*Math.PI/5);
      for (const side of [-1,1]) {
        const x = side*(1.25+arch*0.18);
        const flank = oval(inner,trim,x,3.53+arch*0.25,z,0.82*size,0.29,0.49*size);
        flank.rotation.z = -side*0.62;
        const scale = oval(inner,shell,x+side*0.075,3.64+arch*0.25,z,0.72*size,0.31,0.41*size);
        scale.rotation.z = flank.rotation.z;
        const stud = oval(inner,trim,x+side*0.38,3.90+arch*0.25,z,0.27,0.20,0.22);
        stud.rotation.z = flank.rotation.z;
      }
      oval(inner,jointMetal,0,4.16+arch*0.48,z,0.73*size,0.23,0.51*size);
      oval(inner,armor,0,4.34+arch*0.48,z,0.64*size,0.28,0.44*size);
      oval(inner,trim,0,4.57+arch*0.48,z,0.28*size,0.17,0.23*size);
    }
    oval(inner,jointMetal,0,2.90,2.23,0.85,0.66,0.75);
    const head = joint(inner,'head',0,2.95,2.37,V(0,0.15,1.57));
    head.userData.tiltRange = 0.54;
    limbs.push(head);
    oval(head,armor,0,0.17,0.22,1.24,0.80,0.97);
    face(head,finish,{width:1.07,height:0.66,depth:1.08,beak:true});
    for (const side of [-1,1]) {
      oval(head,trim,side*0.97,0.33,0.14,0.31,0.26,0.68).rotation.y = -side*0.32;
      oval(head,armor,side*0.76,0.57,0.19,0.38,0.25,0.60).rotation.y = side*0.25;
    }
    legs(inner,limbs,finish,{frontY:2.59,backY:2.52,frontZ:1.53,backZ:-2.12,spread:1.26,width:0.67,foot:0.20});
    tail(inner,limbs,finish,[0,2.46,-2.83],[[0,0,0],[0.10,-0.18,-0.69],[0.26,-0.23,-1.37],[0.41,-0.08,-1.92]],[0.72,0.53,0.37,0.28],true);
    return {inner,limbs,mid:2.61,turned:1.06,flex:flexLegs,zones:{body:[shell,armor],joints:[jointMetal],parts:[trim]}};
  }
  // Soft bevels keep the plates glossy and the silhouettes clear at thumbnail size.
  function plate(parent,material,outline,x,y,z,depth=0.17,yaw=0) {
    const corners = outline.map(([x,y])=>new THREE.Vector2(x,y));
    const shape = new THREE.Shape();
    const start = corners[0].clone().lerp(corners[1],0.17);
    shape.moveTo(start.x,start.y);
    for (let i=1;i<=corners.length;i++) {
      const center = corners[i%corners.length];
      const before = center.clone().lerp(corners[i-1],0.17);
      const after = center.clone().lerp(corners[(i+1)%corners.length],0.17);
      shape.lineTo(before.x,before.y);
      shape.quadraticCurveTo(center.x,center.y,after.x,after.y);
    }
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape,{
      depth, bevelEnabled:true, bevelThickness:0.045, bevelSize:0.045, bevelSegments:3, curveSegments:6
    });
    geometry.translate(0,0,-depth/2);
    const piece = part(parent,geometry,material,x,y,z);
    piece.rotation.y = yaw;
    return piece;
  }

  function horn(parent,finish,anchor,tip,radius) {
    const from = V(...anchor), to = V(...tip);
    const axis = to.clone().sub(from).normalize();
    collar(parent,finish.joint,from,axis,radius*0.83,0.053);
    sleeve(parent,finish.trim,from,to,radius,radius*0.13);
    oval(parent,finish.trim,...to.toArray(),radius*0.17,radius*0.18,radius*0.19);
  }

  function modelSettings(config) {
    return {
      shell:painted(config.colors[0]),
      joint:alloy(config.colors[1]),
      trim:alloy(config.colors[2]),
      light:config.colors[3]
    };
  }

  function frill(head,finish) {
    const outline = [[-1.47,-0.25],[-1.73,0.85],[-1.38,1.36],[-0.68,1.62],[0,1.50],
      [0.68,1.62],[1.38,1.36],[1.73,0.85],[1.47,-0.25],[0.56,-0.57],[-0.56,-0.57]];
    plate(head,finish.trim,outline,0,0.28,-0.46,0.20).rotation.x = -0.22;
    plate(head,finish.shell,outline.map(([x,y])=>[x*0.86,y*0.87]),0,0.30,-0.34,0.15).rotation.x = -0.22;
    for (const side of [-1,1]) {
      oval(head,finish.joint,side*0.98,1.08,-0.21,0.35,0.42,0.13).rotation.z = -side*0.37;
      oval(head,finish.trim,side*0.98,1.08,-0.10,0.19,0.26,0.06).rotation.z = -side*0.37;
      horn(head,finish,[side*0.68,0.60,0.49],[side*0.98,1.40,1.10],0.26);
    }
    horn(head,finish,[0,0.25,1.14],[0,0.70,1.69],0.19);
  }

  function stegoPlates(inner,finish) {
    const sizes = [0.51,0.78,1.12,1.36,1.22,0.91,0.54];
    sizes.forEach((height,i)=>{
      const z = 1.76-i*0.60, y = 4.28+Math.sin(i*Math.PI/7)*0.56;
      const flank = i%2===0 ? -1 : 1;
      const points = [[-0.55,-0.14],[0.53,-0.10],[0.63,height*0.27],
        [0.19,height],[-0.23,height*0.86],[-0.59,height*0.44]];
      oval(inner,finish.joint,flank*0.16,y,z,0.36,0.29,0.47);
      const main = plate(inner,finish.trim,points,flank*0.17,y,z,0.22,Math.PI/2);
      main.rotation.z = flank*0.13;
      plate(main,finish.shell,points.map(([x,y])=>[x*0.74,y*0.70]),0,0.06,0.133,0.065);
      plate(main,finish.shell,points.map(([x,y])=>[x*0.74,y*0.70]),0,0.06,-0.133,0.065);
    });
  }

  function grounded(config) {
    const inner = new THREE.Group(), limbs = [], finish = modelSettings(config);
    const {shell,joint:jointMetal,trim} = finish;
    const {width,bodyY,length,bodyDepth,headAt,headSize,stance,tailAt,tailPath,tailRadii} = config;
    oval(inner,jointMetal,0,bodyY-0.36,-0.13,width*0.96,bodyDepth*0.86,length*0.97);
    oval(inner,shell,0,bodyY,0,width,bodyDepth,length);
    oval(inner,trim,0,bodyY-0.54,length*0.52,width*0.78,bodyDepth*0.53,length*0.47);
    for (const side of [-1,1]) {
      const panel = oval(inner,shell,side*width*0.70,bodyY+0.12,-0.13,width*0.34,bodyDepth*0.67,length*0.77);
      panel.rotation.z = -side*0.20;
      for (let i=0;i<4;i++) {
        oval(inner,trim,side*(width*1.003-i*0.068),bodyY-0.05,0.67-i*0.42,0.10,0.097,0.18)
          .rotation.x = 0.34;
      }
    }
    legs(inner,limbs,finish,stance);
    const headBase = config.neck ? extendedNeck(inner,limbs,finish,headAt,config.neck) : inner;
    const head = joint(headBase,'head',...(config.neck ? config.neck.at(-1).slice(0,3) : headAt),V(0,0.15,headSize.depth*1.25));
    head.userData.tiltRange = config.feature==='frill' ? 0.46 : 0.55;
    limbs.push(head);
    oval(headBase,jointMetal,head.position.x,head.position.y,head.position.z,headSize.width*0.67,
      headSize.height*0.74,headSize.depth*0.64);
    face(head,finish,{...headSize,beak:true});
    if (config.feature==='frill') frill(head,finish);
    if (config.feature==='plates') stegoPlates(inner,finish);
    tail(inner,limbs,finish,tailAt,tailPath,tailRadii,false);
    if (config.feature==='plates') {
      const tailPivot = limbs.at(-1);
      const [x,y,z] = tailPath.at(-2);
      for (const side of [-1,1]) {
        horn(tailPivot,finish,[x+side*0.14,y,z],[x+side*0.48,y+0.37,z-0.35],0.13);
      }
    }
    return {inner,limbs,mid:config.mid,turned:config.turned,flex:flexLegs,
      zones:{body:[shell],joints:[jointMetal],parts:[trim]}};
  }

  function extendedNeck(inner,limbs,finish,origin,points) {
    const [x,y,z] = origin;
    const neck = joint(inner,'neck',x,y,z,V(...points.at(-1).slice(0,3)));
    neck.userData.tiltRange = 0.32;
    limbs.push(neck);
    points.slice(1).forEach(([x,y,z,r],i)=>{
      const [sx,sy,sz,base] = points[i];
      const start=V(sx,sy,sz), end=V(x,y,z), axis=end.clone().sub(start).normalize();
      oval(neck,finish.joint,sx,sy,sz,base*0.83,base*0.87,base*0.84);
      sleeve(neck,finish.shell,start.clone().addScaledVector(axis,0.045),end,base,r,0.95);
      collar(neck,finish.trim,end,axis,r*0.90,0.059);
    });
    return neck;
  }

  function flexBiped() {
    flexLegs.call(this);
    for (const limb of this.limbs) {
      if (limb.userData.limb==='elbow') {
        const swing = limb.parent.rotation;
        limb.rotation.x = -Math.min(0.88,Math.abs(swing.x)*0.57+Math.abs(swing.z)*0.23);
      }
    }
  }

  function grasp(arm,limbs,finish,side,length,width,feathers) {
    const elbow = joint(arm,'elbow',side*0.09,-length*0.52,0.07,V(0,-length*0.44,0.18));
    elbow.userData.hinge = true;
    limbs.push(elbow);
    sleeve(arm,finish.shell,V(0,-0.09,0),elbow.position.clone(),width,width*0.73);
    oval(elbow,finish.joint,0,0,0,width*0.69,width*0.69,width*0.69);
    sleeve(elbow,finish.shell,V(0,-0.06,0),V(0,-length*0.36,0.18),width*0.60,width*0.47);
    oval(elbow,finish.trim,0,-length*0.45,0.22,width*0.53,width*0.62,width*0.69);
    for (const finger of [-1,0,1]) {
      oval(elbow,finish.trim,finger*width*0.38,-length*0.51,0.29,width*0.16,0.098,width*0.25);
    }
    if (feathers) {
      for (let i=0;i<4;i++) {
        const plume=oval(elbow,i%2===0?finish.trim:finish.shell,side*(width*0.62+i*0.07),
          -0.14-i*0.135,-0.06-i*0.09,width*0.27,0.24+i*0.04,0.095);
        plume.rotation.z = side*(0.78+i*0.11);
      }
    }
  }

  function hindLeg(parent,limbs,finish,side,{hipY,hipZ,hipSpread,legWidth,footReach,raisedToe}) {
    const leg = joint(parent,'leg',side*hipSpread,hipY,hipZ,V(0,-hipY,footReach),side===-1 ? 0 : Math.PI);
    limbs.push(leg);
    oval(leg,finish.joint,0,0,0,legWidth,legWidth*0.93,legWidth*0.95);
    hardware(leg,finish.joint,finish.trim,side*legWidth*0.88,-0.03,0,side,legWidth*0.62);
    const stroke = -hipY*0.54;
    sleeve(leg,finish.shell,V(0,-0.10,0),V(side*0.07,stroke,0.22),legWidth,legWidth*0.66,1.03);
    const knee = joint(leg,'knee',side*0.07,stroke,0.22,V(0,-hipY-stroke,footReach-0.22));
    knee.userData.hinge = true;
    limbs.push(knee);
    oval(knee,finish.joint,0,0,0,legWidth*0.68,legWidth*0.68,legWidth*0.68);
    const floor = -hipY-stroke;
    sleeve(knee,finish.shell,V(0,-0.10,0),V(0,floor+0.37,-0.04),legWidth*0.66,legWidth*0.59);
    oval(knee,finish.shell,0,floor+0.24,footReach-0.28,legWidth*0.84,0.24,footReach*0.81);
    for (const toe of [-1,0,1]) {
      const higher=raisedToe && toe===0 ? 0.19 : 0;
      oval(knee,finish.trim,toe*legWidth*0.51,floor+0.12+higher,footReach*1.55-0.23,
        legWidth*0.18,0.11+higher*0.39,footReach*0.31);
    }
  }

  function decorateHead(head,finish,kind,depth) {
    switch (kind) {
      case 'trumpet':
        sleeve(head,finish.shell,V(0,0.20,-0.46),V(0,0.89,-0.88),0.40,0.27,0.95);
        sleeve(head,finish.trim,V(0,0.84,-0.85),V(0,1.36,-1.76),0.27,0.13,0.88);
        oval(head,finish.shell,0,1.36,-1.75,0.16,0.17,0.31).rotation.x = -0.58;
        break;
      case 'dome':
        oval(head,finish.joint,0,0.59,-0.12,0.86,0.61,0.78);
        oval(head,finish.trim,0,0.76,-0.09,0.78,0.70,0.69);
        for (let i=0;i<7;i++) {
          const angle=i*Math.PI/6;
          oval(head,finish.shell,(i-3)*0.21,0.67+Math.sin(angle)*0.065,-0.61,0.16,0.12,0.17);
        }
        break;
      case 'duckbill':
        oval(head,finish.trim,0,-0.08,depth*1.31,0.68,0.18,0.59);
        oval(head,finish.joint,0,-0.14,depth*1.72,0.55,0.07,0.16);
        break;
      case 'twins':
        for (const side of [-1,1]) {
          const fin = [[-0.57,-0.11],[0.60,-0.09],[0.51,0.20],[0.24,0.59],[-0.16,0.76],[-0.48,0.50]];
          plate(head,finish.trim,fin,side*0.34,0.50,-0.02,0.15,Math.PI/2).rotation.z = side*0.11;
        }
        break;
      case 'brows':
        for (const side of [-1,1]) horn(head,finish,[side*0.66,0.46,0.32],[side*0.94,0.86,0.54],0.25);
        break;
      case 'swift':
        for (const side of [-1,1]) {
          const plume=oval(head,finish.trim,side*0.39,0.58,-0.37,0.15,0.18,0.58);
          plume.rotation.y = side*0.19;
          plume.rotation.x = -0.49;
        }
        break;
      case 'fan':
        sleeve(head,finish.trim,V(0,0.19,-0.25),V(0,1.00,-0.39),0.32,0.10,0.66);
        break;
    }
  }

  function decorateBack(inner,limbs,finish,config) {
    if (config.feature==='sail') {
      const fin = [[-2.45,-0.14],[2.6,-0.17],[2.20,0.39],[1.40,1.25],
        [0.63,1.91],[-0.18,2.06],[-0.91,1.81],[-1.75,1.23],[-2.22,0.58]];
      const sail=plate(inner,finish.trim,fin,0,config.bodyY+0.64,-0.30,0.23,Math.PI/2);
      plate(sail,finish.shell,fin.map(([x,y])=>[x*0.90,y*0.84]),0,0.05,0.15,0.07);
      plate(sail,finish.shell,fin.map(([x,y])=>[x*0.90,y*0.84]),0,0.05,-0.15,0.07);
      for (const side of [-1,1]) for (let i=0;i<5;i++) {
        const x = -1.72+i*0.80, height = 0.65+Math.sin((i+0.6)*Math.PI/5)*0.85;
        stick(sail,finish.trim,V(x,0.02,side*0.20),V(x*0.76-0.18,height,side*0.205),0.056,0.033);
      }
    }
    if (config.feature==='fan') {
      const tailPivot = limbs.at(-1);
      const [x,y,z] = config.tailPath.at(-2);
      for (let i=-3;i<=3;i++) {
        const plume=oval(tailPivot,i%2===0?finish.trim:finish.shell,x+i*0.23,y+0.57-Math.abs(i)*0.068,z-0.03,
          0.18,0.23,0.84-Math.abs(i)*0.07);
        plume.rotation.x = 0.62;
        plume.rotation.y = i*0.24;
      }
    }
  }

  function biped(config) {
    const finish = modelSettings(config), {shell,joint:jointMetal,trim} = finish;
    const inner = new THREE.Group(), limbs = [];
    const {width,bodyY,length,hipY,hipZ,hipSpread,headAt,headSize,armLength,armWidth,feathers} = config;
    oval(inner,jointMetal,0,bodyY-0.45,-0.15,width*0.98,0.99,length*0.96);
    oval(inner,shell,0,bodyY,0,width,config.bodyDepth,length);
    oval(inner,shell,0,hipY+0.57,hipZ,width*0.88,0.83,length*0.56);
    oval(inner,trim,0,bodyY-0.32,length*0.59,width*0.74,0.62,length*0.58).rotation.x = -0.16;
    const throat = V(0,bodyY-0.10,length*0.54), skull = V(...headAt);
    sleeve(inner,jointMetal,throat,skull,width*0.56,headSize.width*0.61,1);
    sleeve(inner,shell,throat.clone().lerp(skull,0.17),skull.clone().lerp(throat,0.05),
      width*0.54,headSize.width*0.59,0.96);
    const head = joint(inner,'head',...headAt,V(0,0.16,headSize.depth*1.30));
    head.userData.tiltRange=0.59;
    limbs.push(head);
    face(head,finish,{...headSize,beak:['duckbill','fan'].includes(config.feature)});
    decorateHead(head,finish,config.feature,headSize.depth);
    for (const side of [-1,1]) {
      hindLeg(inner,limbs,finish,side,config);
      const shoulderX=side*width*0.80, shoulderY=bodyY-0.34, shoulderZ=length*0.67;
      const arm = joint(inner,'arm',shoulderX,shoulderY,shoulderZ,V(side*0.1,-armLength,0.22));
      limbs.push(arm);
      oval(arm,jointMetal,0,0,0,armWidth,armWidth,armWidth);
      hardware(arm,jointMetal,trim,side*armWidth*0.84,-0.03,0,side,armWidth*0.68);
      grasp(arm,limbs,finish,side,armLength,armWidth,feathers);
    }
    tail(inner,limbs,finish,config.tailAt,config.tailPath,config.tailRadii,false);
    decorateBack(inner,limbs,finish,config);
    return {inner,limbs,mid:config.mid,turned:config.turned,flex:flexBiped,
      zones:{body:[shell],joints:[jointMetal],parts:[trim]}};
  }

  const groundedDesigns = {
    'three-horn-dino': {
      colors:[0x3474be,0x263d5e,0xc5dce5,0x8feeff], feature:'frill', turned:0.56, mid:3.05,
      width:1.99,bodyY:3.42,length:2.85,bodyDepth:1.32,
      headAt:[0,3.64,2.18],headSize:{width:1.03,height:0.64,depth:1.15},
      stance:{frontY:2.72,backY:2.99,frontZ:1.41,backZ:-1.94,spread:1.22,width:0.74,foot:0.25},
      tailAt:[0,2.88,-2.56],tailPath:[[0,0,0],[-0.22,-0.11,-0.90],[-0.48,-0.17,-1.70],[-0.82,0.03,-2.48]],
      tailRadii:[0.75,0.54,0.30,0.11]
    },
    'plate-back-dino': {
      colors:[0xd77734,0x674435,0xd9a951,0xffe0a7],feature:'plates',turned:1.02,mid:3.57,
      width:1.64,bodyY:3.80,length:2.70,bodyDepth:1.26,
      headAt:[0,2.86,2.33],headSize:{width:0.65,height:0.49,depth:0.88},
      stance:{frontY:2.42,backY:3.32,frontZ:1.30,backZ:-1.75,spread:1.08,width:0.63,foot:0.21},
      tailAt:[0,3.52,-2.34],tailPath:[[0,0,0],[-0.20,-0.29,-1.15],[-0.52,-0.21,-2.17],[-0.91,0.08,-3.18]],
      tailRadii:[0.72,0.53,0.30,0.10]
    },
    'whip-tail-dino': {
      colors:[0x88aa43,0x475236,0xc4a056,0xe4ff97],turned:1.11,mid:3.08,
      width:1.46,bodyY:3.12,length:2.28,bodyDepth:1.05,
      headAt:[0,3.10,1.71],headSize:{width:0.59,height:0.52,depth:0.81},
      neck:[[0,0,0,0.82],[0,0.28,0.81,0.70],[0,0.67,1.70,0.55],[0,0.87,2.55,0.38]],
      stance:{frontY:2.45,backY:2.63,frontZ:1.13,backZ:-1.61,spread:0.87,width:0.57,foot:0.20},
      tailAt:[0,3.07,-1.95],tailPath:[[0,0,0],[-0.30,0.06,-1.02],[-0.68,0.03,-2.12],
        [-1.08,-0.21,-3.31],[-1.56,-0.40,-4.41],[-2.24,-0.17,-5.34],[-2.94,0.25,-6.05]],
      tailRadii:[0.70,0.55,0.42,0.31,0.20,0.13,0.07]
    }
  };

  const bipedDesigns = {
    'trumpet-crest-dino': {
      colors:[0xd56389,0x60364c,0xe6c58d,0xffe39d],feature:'trumpet',turned:0.91,mid:4.07,
      width:1.10,bodyY:4.56,length:1.75,bodyDepth:1.22,headAt:[0,6.18,1.47],headSize:{width:0.67,height:0.64,depth:0.98},
      hipY:3.52,hipZ:-0.55,hipSpread:0.76,legWidth:0.56,footReach:0.68,armLength:1.83,armWidth:0.28,
      tailAt:[0,4.08,-1.52],tailPath:[[0,0,0],[-0.12,-0.16,-1.03],[-0.34,-0.43,-2.13],[-0.66,-0.23,-3.21]],
      tailRadii:[0.77,0.53,0.30,0.095]
    },
    'sail-back-dino': {
      colors:[0x268e93,0x294d56,0xe7994b,0xffd893],feature:'sail',turned:1.13,mid:4.08,
      width:1.08,bodyY:4.54,length:2.17,bodyDepth:1.03,headAt:[0,5.72,1.95],headSize:{width:0.58,height:0.56,depth:1.33},
      hipY:3.65,hipZ:-0.63,hipSpread:0.77,legWidth:0.59,footReach:0.84,armLength:1.34,armWidth:0.31,
      tailAt:[0,4.37,-1.90],tailPath:[[0,0,0],[-0.22,0.01,-1.15],[-0.58,-0.05,-2.24],[-0.92,0.23,-3.63]],
      tailRadii:[0.78,0.59,0.39,0.13]
    },
    'duck-bill-dino': {
      colors:[0x7a77c5,0x3f4268,0xe3ae5c,0xa7efff],feature:'duckbill',turned:0.57,mid:3.92,
      width:1.33,bodyY:4.45,length:1.92,bodyDepth:1.41,headAt:[0,5.90,1.58],headSize:{width:0.78,height:0.59,depth:0.94},
      hipY:3.45,hipZ:-0.49,hipSpread:0.82,legWidth:0.59,footReach:0.74,armLength:1.50,armWidth:0.35,
      tailAt:[0,3.89,-1.70],tailPath:[[0,0,0],[-0.23,-0.22,-1.20],[-0.66,-0.42,-2.32],[-1.03,-0.07,-3.34]],
      tailRadii:[0.82,0.56,0.30,0.11]
    },
    'dome-head-dino': {
      colors:[0xd1aa3c,0x6a5351,0xe3ce8b,0xf9f2bb],feature:'dome',turned:0.65,mid:3.67,
      width:1.00,bodyY:4.06,length:1.22,bodyDepth:1.06,headAt:[0,5.50,1.04],headSize:{width:0.74,height:0.61,depth:0.61},
      hipY:3.17,hipZ:-0.35,hipSpread:0.65,legWidth:0.58,footReach:0.67,armLength:1.16,armWidth:0.29,
      tailAt:[0,3.73,-1.18],tailPath:[[0,0,0],[-0.22,-0.15,-0.93],[-0.54,-0.30,-1.78],[-0.88,-0.13,-2.57]],
      tailRadii:[0.69,0.45,0.26,0.093]
    },
    'swift-claw-dino': {
      colors:[0x48b2ca,0x345a74,0xa6c960,0xcdf884],feature:'swift',turned:1.02,mid:3.8,feathers:true,raisedToe:true,
      width:0.80,bodyY:4.38,length:1.68,bodyDepth:0.91,headAt:[0,5.66,1.63],headSize:{width:0.54,height:0.50,depth:1.06},
      hipY:3.66,hipZ:-0.58,hipSpread:0.57,legWidth:0.50,footReach:0.77,armLength:1.52,armWidth:0.24,
      tailAt:[0,4.40,-1.48],tailPath:[[0,0,0],[-0.22,-0.04,-1.11],[-0.61,0.06,-2.36],[-1.04,0.17,-3.66]],
      tailRadii:[0.66,0.43,0.23,0.085]
    },
    'twin-crest-dino': {
      colors:[0x68bd9e,0x3f6256,0xe49579,0xffc5a8],feature:'twins',turned:0.83,mid:3.93,
      width:0.92,bodyY:4.41,length:1.67,bodyDepth:0.92,headAt:[0,6.06,1.16],headSize:{width:0.62,height:0.50,depth:1.02},
      hipY:3.62,hipZ:-0.55,hipSpread:0.64,legWidth:0.53,footReach:0.72,armLength:1.34,armWidth:0.25,
      tailAt:[0,4.12,-1.48],tailPath:[[0,0,0],[-0.24,-0.16,-1.07],[-0.54,-0.15,-2.12],[-0.91,0.21,-3.26]],
      tailRadii:[0.69,0.47,0.27,0.10]
    },
    'horn-brow-dino': {
      colors:[0xb9544c,0x543e43,0xd7b6a3,0xffc76e],feature:'brows',turned:0.72,mid:4.16,
      width:1.23,bodyY:4.54,length:1.87,bodyDepth:1.16,headAt:[0,6.00,1.50],headSize:{width:0.96,height:0.74,depth:0.95},
      hipY:3.69,hipZ:-0.53,hipSpread:0.82,legWidth:0.68,footReach:0.83,armLength:0.82,armWidth:0.27,
      tailAt:[0,4.22,-1.51],tailPath:[[0,0,0],[-0.31,-0.12,-1.14],[-0.68,-0.22,-2.20],[-1.03,0.16,-3.20]],
      tailRadii:[0.89,0.59,0.34,0.105]
    },
    'feather-fan-dino': {
      colors:[0x9d4b87,0x5e3a68,0xeb9650,0xffd692],feature:'fan',turned:0.87,mid:3.80,feathers:true,
      width:0.93,bodyY:4.32,length:1.32,bodyDepth:0.98,headAt:[0,5.67,1.01],headSize:{width:0.68,height:0.58,depth:0.77},
      hipY:3.52,hipZ:-0.38,hipSpread:0.64,legWidth:0.52,footReach:0.68,armLength:1.39,armWidth:0.26,
      tailAt:[0,4.02,-1.13],tailPath:[[0,0,0],[-0.32,0.24,-0.76],[-0.59,0.49,-1.46],[-0.93,0.80,-2.10]],
      tailRadii:[0.61,0.43,0.28,0.13]
    }
  };

  const models = {
    'long-neck-dino':longNeck,
    'club-tail-dino':clubTail,
    ...Object.fromEntries(Object.entries(groundedDesigns).map(([name,design])=>[name,()=>grounded(design)])),
    ...Object.fromEntries(Object.entries(bipedDesigns).map(([name,design])=>[name,()=>biped(design)]))
  };
  return Object.fromEntries(Object.entries(models).map(([name,create])=>[name,()=>{
    const model = create(), inner = new THREE.Group();
    const drop = settleDinoStance(model.inner,model.limbs);
    inner.add(model.inner);
    return {...model,inner,mid:model.mid-drop};
  }]));
})();
