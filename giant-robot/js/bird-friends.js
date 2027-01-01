// Age 5. Each bird has a different silhouette and its own flight rhythm.
// Dimensions are in world units, with +z forward and feet on y=0.
const BirdFriends = (() => {
  const roster = [
    {id:'eagle-bird', name:'Broadwing Eagle', colors:[0x634332,0xffe4b6,0xeeb32f], bill:'hook', wings:'broad', span:3.5, legs:1.15, neck:0.54, tail:1.55, pace:1.12, beat:0.77},
    {id:'macaw-bird', name:'Scarlet Macaw', colors:[0xd43247,0x146ece,0xfac736], bill:'hook', wings:'long', span:3.1, legs:0.91, neck:0.45, tail:2.45, tailForm:'stream', pace:1.13, beat:1.12},
    {id:'owl-bird', name:'Moon Owl', colors:[0x756693,0xd5c9ef,0xeec47f], bill:'owl', wings:'broad', span:3.25, legs:0.73, neck:0.28, tail:1.15, crest:'ears', pace:0.91, beat:0.84},
    {id:'kingfisher-bird', name:'River Kingfisher', colors:[0x137eaf,0xf08032,0xb8e8ec], bill:'spear', wings:'point', span:2.65, legs:0.71, neck:0.33, tail:1.13, pace:1.32, beat:1.55},
    {id:'hummingbird-bird', name:'Jewel Hummingbird', colors:[0x29ae79,0xbe4c99,0xc0eaae], bill:'needle', wings:'point', span:2.28, legs:0.53, neck:0.31, tail:1.45, tailForm:'fork', scale:0.84, pace:1.43, beat:2.35},
    {id:'toucan-bird', name:'Rainbow Toucan', colors:[0x283d56,0xf1e8d2,0xffa234], bill:'toucan', wings:'broad', span:2.7, legs:1, neck:0.52, tail:1.7, pace:0.95, beat:1.27},
    {id:'cockatoo-bird', name:'Crest Cockatoo', colors:[0xe5dfd1,0xe9c62d,0x687e91], bill:'hook', wings:'long', span:2.95, legs:0.94, neck:0.51, tail:1.65, crest:'sweep', pace:1.04, beat:1.2},
    {id:'crane-bird', name:'Silver Crane', colors:[0xb7ccd7,0x4d6680,0xda5a54], bill:'spear', wings:'long', span:3.6, legs:2.04, neck:1.64, tail:1.26, crest:'cap', pace:1.04, beat:0.72},
    {id:'flamingo-bird', name:'Coral Flamingo', colors:[0xf37c96,0xf9bbc8,0x483446], bill:'bent', wings:'long', span:3.05, legs:2.2, neck:1.7, tail:1.05, pace:0.94, beat:0.91},
    {id:'puffin-bird', name:'Cliff Puffin', colors:[0x32485f,0xf4e6d5,0xf77a38], bill:'puffin', wings:'point', span:2.2, legs:0.65, neck:0.31, tail:0.92, pace:1.06, beat:1.68},
    {id:'swallow-bird', name:'Sky Swallow', colors:[0x4375c2,0xfacfa0,0xc45956], bill:'owl', wings:'point', span:3.35, legs:0.56, neck:0.28, tail:2.32, tailForm:'fork', scale:0.91, pace:1.51, beat:1.5},
    {id:'hornbill-bird', name:'Golden Hornbill', colors:[0x4e4264,0xfbd98b,0xf9a13e], bill:'hornbill', wings:'broad', span:3.3, legs:1.06, neck:0.52, tail:1.94, pace:1.06, beat:0.97},
    {id:'woodpecker-bird', name:'Crimson Woodpecker', colors:[0x364752,0xf1e4cf,0xd34046], bill:'spear', wings:'point', span:2.58, legs:0.83, neck:0.41, tail:1.48, crest:'spike', pace:1.12, beat:1.45},
    {id:'peacock-bird', name:'Fan Tail Peacock', colors:[0x207fa9,0x27a175,0xeeb247], bill:'short', wings:'broad', span:2.94, legs:1.11, neck:1.0, tail:2.22, tailForm:'fan', crest:'crown', pace:0.87, beat:0.96},
  ];
  const wingShapes = {
    broad:{width:1.08, sweep:0.72, reach:[0.93,1.12,1.24,1.21,1.06]},
    long:{width:0.88, sweep:0.88, reach:[0.90,1.08,1.30,1.23,0.99]},
    point:{width:0.72, sweep:1.17, reach:[0.75,0.91,1.14,1.34,1.48]},
  };
  // Length, width and depths at the base, middle and tip of each bill.
  const bills = {
    hook:[1.15,0.42,[0.23,0.38,0.32],[0.06,0.05,-0.25]],
    owl:[0.57,0.29,[0.20,0.23,0.14],[0,0.06,-0.12]],
    spear:[1.55,0.30,[0.17,0.13,0.05],[0.04,0.01,-0.03]],
    needle:[1.62,0.13,[0.10,0.07,0.03],[0.03,0.03,0]],
    toucan:[1.97,0.48,[0.42,0.54,0.36],[0.08,0.15,-0.02]],
    bent:[1.23,0.32,[0.20,0.27,0.19],[0.07,0,-0.34]],
    puffin:[0.86,0.36,[0.43,0.37,0.14],[0.09,0.03,-0.07]],
    hornbill:[1.86,0.42,[0.34,0.42,0.24],[0.03,0.13,-0.15]],
    short:[0.81,0.26,[0.17,0.15,0.08],[0.08,0.035,0]],
  };
  const bulb = new THREE.SphereGeometry(1,18,12);
  const smallBulb = new THREE.SphereGeometry(1,12,8);
  const piston = new THREE.CylinderGeometry(1,1,1,12);
  const feathers = new THREE.SphereGeometry(1,12,8);
  const metal = (color,roughness=0.34) => new THREE.MeshStandardMaterial({color,roughness,metalness:0.32});
  function create(spec){
    const inner = new THREE.Group(), limbs = [];
    const [shellColor,trimColor,accentColor] = spec.colors;
    const shell = metal(shellColor), trim = metal(trimColor), accent = metal(accentColor,0.31);
    const edge = metal(new THREE.Color(shellColor).lerp(new THREE.Color(trimColor),0.48),0.29);
    const dark = metal(0x2e414a,0.42), silver = metal(0xa1b2b9);
    const lens = new THREE.MeshStandardMaterial({color:0xf8f4db,roughness:0.24});
    const pupil = metal(0x10242d,0.22);
    function hub(parent,x,y,z){
      const g = new THREE.Group();
      g.position.set(x,y,z); parent.add(g);
      return g;
    }
    function joint(parent,name,kind,x,y,z,vertical,limits,horizontal,turnLimits,side=1){
      const g = hub(parent,x,y,z);
      g.name = name;
      g.userData = {limb:kind,side,base:g.position.clone(),rest:new THREE.Vector3(side,0,0),
        control:{vertical,limits,horizontal,turnLimits}};
      limbs.push(g);
      return g;
    }
    function oval(parent,mat,x,y,z,w,h,d,geometry=bulb){
      const m = new THREE.Mesh(geometry,mat);
      m.position.set(x,y,z); m.scale.set(w,h,d); parent.add(m);
      return m;
    }
    function rod(parent,mat,from,to,width,geometry=piston,depth=width){
      const start = new THREE.Vector3(...from), delta = new THREE.Vector3(...to).sub(start);
      const mid = start.addScaledVector(delta,0.5);
      const length = geometry===piston ? delta.length() : delta.length()/2;
      const m = oval(parent,mat,mid.x,mid.y,mid.z,width,length,depth,geometry);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
      return m;
    }
    // These tapered metal panels overlap like feathers and pivot with their wing or tail.
    function vane(parent,mat,from,to,width,depth=0.14){
      return rod(parent,mat,from,to,width,feathers,depth);
    }
    const tallLegs = spec.legs>1.4, hipHeight = spec.legs-(tallLegs?0.26:0.08);
    const compact = ['owl','puffin'].includes(spec.bill), y = hipHeight+0.78;
    const body = oval(inner,shell,0,y,0,0.91,compact?1.24:0.91,compact?1.02:1.56);
    body.castShadow = true;
    oval(inner,trim,0,y-0.18,0.62,0.82,compact?0.93:0.65,compact?0.72:1.0);
    oval(inner,dark,0,y-0.47,0.02,0.56,0.26,0.85,smallBulb);
    for(const side of [-1,1]){
      const label = side<0?'Left':'Right';
      const g = joint(inner,label+' leg','leg',side*0.49,hipHeight,-0.03,'x',[-0.65,0.65],'y',[-0.35,0.35],side);
      const shin = tallLegs ? 0.09 : 0.13;
      const bend = [side*0.085,-hipHeight*0.45,tallLegs?0.44:0.23];
      const ankle = [side*0.04,-hipHeight*0.55+0.13,tallLegs?-0.62:-0.30];
      const knee = joint(g,label+' knee','knee',...bend,'x',[-0.15,0.84],null,null,side);
      rod(g,dark,[0,0,0],bend,shin+0.065);
      rod(knee,silver,[0,0,0],ankle,shin);
      oval(knee,accent,0,0,0,shin+0.095,shin+0.085,shin+0.085,smallBulb);
      oval(knee,dark,...ankle,0.23,0.12,0.25,smallBulb);
      for(let i=-1;i<=1;i++){
        vane(knee,accent,ankle,[ankle[0]+i*0.24,ankle[1]-0.05,ankle[2]+0.61-Math.abs(i)*0.07],0.078,0.068);
      }
    }
    const tall = spec.neck>1.3;
    const neck = joint(inner,'Head','head',0,y+0.44,compact?0.36:0.73,'x',[-0.49,0.5],'y',[-0.91,0.91]);
    const neckTop = [0,spec.neck,tall?0.36:0.07];
    if(tall){
      const bend = [0,spec.neck*0.52,spec.bill==='bent'?-0.23:0.05];
      rod(neck,dark,[0,0,0],bend,0.20);
      rod(neck,trim,bend,neckTop,0.19);
      oval(neck,shell,...bend,0.25,0.29,0.25,smallBulb);
    }else{
      rod(neck,dark,[0,-0.05,0],neckTop,0.37);
    }
    const head = hub(neck,...neckTop), radius = spec.bill==='owl' && spec.crest ? 0.79 : tall ? 0.47 : 0.64;
    const crown = oval(head,shell,0,0,0.08,radius,radius*0.91,radius*1.04);
    crown.castShadow = true;
    const forwardEyes = spec.crest==='ears';
    for(const side of [-1,1]){
      const eye = hub(head,side*radius*(forwardEyes?0.49:0.74),radius*0.17,radius*(forwardEyes?0.81:0.48));
      eye.rotation.y = side*(forwardEyes?0.27:0.91);
      const eyeSize = radius*(forwardEyes?0.48:0.33);
      oval(eye,trim,0,0,-0.025,eyeSize*1.55,eyeSize*1.23,eyeSize*0.49,smallBulb);
      oval(eye,dark,0,0,0.025,eyeSize*1.15,eyeSize*1.10,eyeSize*0.5,smallBulb);
      oval(eye,lens,0,0,0.09,eyeSize*0.88,eyeSize*0.92,eyeSize*0.46,smallBulb);
      oval(eye,pupil,0.007,0,0.13+eyeSize*0.18,eyeSize*0.50,eyeSize*0.64,eyeSize*0.26,smallBulb);
      oval(eye,lens,-eyeSize*0.17,eyeSize*0.25,0.14+eyeSize*0.37,eyeSize*0.16,eyeSize*0.16,0.027,smallBulb);
    }
    const bill = hub(head,0,-radius*0.22,radius*0.78);
    const jaw = joint(bill,'Beak','beak',0,-0.03,0,'x',[0,0.58],null,null);
    const [length,width,heights,line] = bills[spec.bill];
    // An elliptical loft gives the bill a true 3D taper. Matching upper and lower seam curves
    // keep the beak closed at rest even for the downward-curved hook and flamingo bill.
    function billMesh(parent,lower){
      const verts = [], indices = [], sides = 20;
      const sections = [0,0.29,0.69,1];
      sections.forEach((along,row)=>{
        const w = width*[0.84,1,0.77,0.035][row];
        const gap = line[Math.min(row,2)];
        const h = heights[Math.min(row,2)]*(row===3 ? 0.055 : lower ? 0.64 : 1);
        for(let i=0;i<sides;i++){
          const angle = i*Math.PI*2/sides;
          verts.push(w*Math.cos(angle),gap+h*Math.sin(angle)*(Math.sin(angle)<0?0.13:1)*(lower?-1:1),along*length);
          if(row<sections.length-1){
            const a = row*sides+i, b = row*sides+(i+1)%sides;
            indices.push(a,b,a+sides,b,b+sides,a+sides);
          }
        }
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
      geo.setIndex(lower?indices.reverse():indices);
      geo.computeVertexNormals();
      const surface = new THREE.Mesh(geo,lower?trim:accent);
      if(!lower) surface.userData.partHandle = jaw.name;
      parent.add(surface);
    }
    billMesh(bill,false); billMesh(jaw,true);
    if(spec.bill==='hornbill') vane(bill,trim,[0,0.26,0.12],[0,0.37,length*0.82],0.32,0.23);
    if(spec.bill==='bent') oval(bill,dark,0,-0.29,length*0.83,width*0.52,0.12,0.23,smallBulb);
    if(spec.crest==='cap') oval(head,accent,0,radius*0.81,0.08,radius*0.66,0.12,radius*0.69,smallBulb);
    if(spec.crest==='ears'){
      for(const side of [-1,1]) vane(head,trim,[side*0.44,0.42,0],[side*0.65,1.01,-0.04],0.16);
    }
    if(['sweep','spike','crown'].includes(spec.crest)){
      const spreading = spec.crest==='crown', plumes = spreading?5:4;
      for(let i=0;i<plumes;i++){
        const x = (i-(plumes-1)/2)*(spreading?0.20:0.105);
        const tip = [x*2,radius*(1.60+0.08*i),spreading?-0.15:-0.47-0.13*i];
        vane(head,spreading?silver:spec.crest==='sweep'?trim:accent,[x,radius*0.7,-0.05],tip,spreading?0.055:0.14);
        if(spreading) oval(head,accent,...tip,0.103,0.12,0.077,smallBulb);
      }
    }
    const tail = joint(inner,'Tail','tail',0,y-0.16,compact?-0.84:-1.12,'x',[-0.52,0.52],'y',[-0.83,0.83]);
    const fan = spec.tailForm==='fan', fork = spec.tailForm==='fork';
    for(let i=-2;i<=2;i++){
      const x = i*(fan?0.70:fork?0.34:0.21), rise = fan?1.92-Math.abs(i)*0.15:0.04;
      const end = [x,rise,-spec.tail*(fork?0.61+Math.abs(i)*0.21:1-Math.abs(i)*0.065)];
      vane(tail,i%2?edge:trim,[i*0.13,0,0.12],end,fan?0.31:0.17);
      if(fan){
        oval(tail,accent,x*0.87,rise*0.86,end[2]*0.86,0.25,0.30,0.14,smallBulb);
        oval(tail,shell,x*0.87,rise*0.86,end[2]*0.86+0.088,0.15,0.19,0.10,smallBulb);
      }
    }
    const {width:w,sweep,reach} = wingShapes[spec.wings];
    for(const side of [-1,1]){
      const name = side<0?'Left wing':'Right wing';
      const wing = joint(inner,name,'wing',side*0.70,y+0.29,0.10,'z',[-1.30,1.30],'y',[-0.8,0.8],side);
      const elbowX = spec.span*0.40, eyebrow = spec.wings==='broad'?0.05:0.22;
      const cover = oval(wing,shell,side*elbowX*0.40,-0.29,-0.28,elbowX*0.70,0.27,w*0.74);
      cover.rotation.z = side*-0.36; cover.castShadow = true;
      oval(wing,silver,0.09*side,0.06,0.12,0.32,0.31,0.32,smallBulb);
      oval(wing,accent,0.13*side,0.07,0.36,0.19,0.18,0.09,smallBulb);
      for(let i=0;i<4;i++){
        vane(wing,i%2?shell:edge,[side*elbowX*i/5,-0.22,0.08-i*0.12],
          [side*(elbowX*0.21+i*elbowX*0.28),-0.65-i*0.13,-w*(0.93+i*0.014)],0.28);
      }
      const tip = joint(wing,name+' tip','wing-tip',side*elbowX,-0.30,-0.39,'z',[-0.76,0.76],'y',[-0.63,0.63],side);
      for(let i=0;i<reach.length;i++){
        vane(tip,[shell,edge,trim,shell,edge][i],[0,-0.015-i*0.065,0.11-i*0.105],
          [side*(spec.span-elbowX)*reach[i],eyebrow-i*0.21,-sweep-i*0.17],w*0.25,0.105);
      }
      oval(tip,trim,side*0.11,-0.02,0.02,0.42,0.21,0.34,smallBulb);
    }
    const top = Math.max(y+1.2,y+0.44+spec.neck+radius*1.89);
    return {inner,limbs,turned:0.48,mid:top*0.50,
      defaultStageSize:1.04*(spec.scale||1),
      zones:{body:[shell],joints:[dark,silver],parts:[trim,accent,edge]},
      flight:{pace:spec.pace,beat:spec.beat,size:1.04*(spec.scale||1)}};
  }
  return {roster,create,models:Object.fromEntries(roster.map(spec=>[spec.id,()=>create(spec)]))};
})();
