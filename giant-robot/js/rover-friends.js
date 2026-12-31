// The Age 4 rover lineup. Forward is +z and the tires rest on y=0.
const RoverFriends = (() => {
  const specs = [
    {id:'mars-scout', name:'Mars Scout', body:0xeaddc7, trim:0xfb6a29, lens:0x75f2ff, shape:'scout', wheels:3, size:[3.5,1.6,5.2], tire:0.77, tools:['turret','whip','sensor'], pace:1},
    {id:'dune-digger', name:'Dune Digger', body:0xffb32c, trim:0x5b442e, lens:0x72efff, shape:'hauler', wheels:3, size:[3.9,1.55,4.9], tire:0.84, tools:['scoop','camera'], pace:0.76},
    {id:'signal-relay', name:'Signal Relay', body:0x4d87e8, trim:0xf9dfb3, lens:0x8ef9fc, shape:'lab', wheels:2, size:[3.5,1.5,4.5], tire:0.85, tools:['dish','sensor'], pace:0.85},
    {id:'solar-ranger', name:'Solar Ranger', body:0x357a79, trim:0xf3bc67, lens:0x82fff1, shape:'sled', wheels:3, size:[3,0.96,5.35], tire:0.63, tools:['solar','camera'], pace:1.06},
    {id:'crystal-claw', name:'Crystal Claw', body:0x9257c4, trim:0xefd1f8, lens:0x75efb0, shape:'scout', wheels:2, size:[3.35,1.4,4.15], tire:0.94, tools:['claw','whip','camera'], pace:0.88},
    {id:'dust-sweeper', name:'Dust Sweeper', body:0x68b577, trim:0xf8d778, lens:0xcdffcc, shape:'pod', wheels:2, size:[3.8,1.02,3.7], tire:0.64, tools:['brush','turret'], pace:0.98},
    {id:'lunar-lab', name:'Lunar Lab', body:0xc7e3e8, trim:0x25afc9, lens:0x8efff4, shape:'lab', wheels:3, size:[3.55,1.9,5.5], tire:0.68, tools:['tanks','sensor','whip'], pace:0.8},
    {id:'rock-hauler', name:'Rock Hauler', body:0xd6543b, trim:0xf3d080, lens:0x91edf8, shape:'hauler', wheels:3, size:[3.2,1.34,5.8], tire:0.88, tools:['bed','camera'], pace:0.73},
    {id:'radar-buggy', name:'Radar Buggy', body:0xa5c13b, trim:0xf0f4d1, lens:0x49dbff, shape:'buggy', wheels:2, size:[2.55,1.25,4.4], tire:1.03, tools:['radar','whip'], pace:1.18},
    {id:'star-mapper', name:'Star Mapper', body:0x4c55ab, trim:0xffcb82, lens:0x79e4ff, shape:'sled', wheels:2, size:[4,1.25,4], tire:0.7, tools:['telescope','whip'], pace:0.92},
    {id:'ice-drill', name:'Ice Drill', body:0x6ab8df, trim:0xe4f6f0, lens:0xffda98, shape:'hauler', wheels:3, size:[3.7,1.45,5.9], tire:0.76, tools:['drill','sensor'], pace:0.79},
    {id:'rescue-rover', name:'Rescue Rover', body:0xee7041, trim:0xf8f4e2, lens:0x79ecff, shape:'buggy', wheels:2, size:[3.1,1.49,4.9], tire:0.85, tools:['beacon','turret'], pace:1.12},
    {id:'sand-sifter', name:'Sand Sifter', body:0xb85e83, trim:0xf8cd97, lens:0x6ef2e7, shape:'lab', wheels:3, size:[3.85,1.4,4.5], tire:0.73, tools:['sifter','whip','sensor'], pace:0.83},
    {id:'orbit-explorer', name:'Orbit Explorer', body:0x915dc4, trim:0xb0dec9, lens:0xb3fff6, shape:'pod', wheels:2, size:[3,1.7,4.55], tire:0.83, tools:['dish','camera'], pace:1.03},
  ];
  const metal = (color, metalness, roughness) => new THREE.MeshStandardMaterial({color,metalness,roughness});
  const vector = (x,y,z) => new THREE.Vector3(x,y,z);
  function create(spec){
    const inner = new THREE.Group();
    const panels = metal(spec.body,0.38,0.33), trim = metal(spec.trim,0.47,0.3);
    const frame = metal(0x485764,0.52,0.4), bare = metal(0xa8b9c5,0.55,0.32);
    const rubber = metal(0x222731,0.06,0.83), tread = metal(0x343d47,0.14,0.75);
    const glass = metal(0x233553,0.56,0.22), cells = metal(0x272d6c,0.38,0.38);
    const lens = new THREE.MeshStandardMaterial({color:spec.lens,emissive:spec.lens,emissiveIntensity:0.47,roughness:0.29});
    const tail = new THREE.MeshBasicMaterial({color:0xff6f54});
    const wheelMark = metal(0xffefc8,0.12,0.46);
    const materials = [panels,trim,frame,bare,rubber,tread,glass,cells,lens,tail,wheelMark];
    const detail = [], pivots = [], wheels = [];
    const [width,height,length] = spec.size;
    const radius = spec.tire, deck = radius+0.32+height, front = length/2, axle = width/2+0.34;
    const group = (parent,x,y,z) => {
      const g = new THREE.Group(); g.position.set(x,y,z); parent.add(g); return g;
    };
    function mesh(parent, geometry, material, x=0, y=0, z=0){
      const m = new THREE.Mesh(geometry,material);
      m.position.set(x,y,z); m.castShadow = true; parent.add(m); return m;
    }
    function shell(g,m,x,y,z,w,h,d,r=0.15){ return mesh(g,rbox(w,h,d,r,4,2),m,x,y,z); }
    function boxPart(g,m,x,y,z,w,h,d){ return mesh(g,new THREE.BoxGeometry(w,h,d),m,x,y,z); }
    function oval(g,m,x,y,z,w,h,d){
      const geo = new THREE.SphereGeometry(1,20,12); geo.scale(w,h,d);
      return mesh(g,geo,m,x,y,z);
    }
    function cylinder(g,m,x,y,z,r,h,top=r,axis='y'){
      const geo = new THREE.CylinderGeometry(top,r,h,20);
      if(axis==='x') geo.rotateZ(Math.PI/2);
      if(axis==='z') geo.rotateX(Math.PI/2);
      return mesh(g,geo,m,x,y,z);
    }
    function bar(g,m,a,b,r){
      const direction = vector(...b).sub(vector(...a));
      const at = vector(...a).addScaledVector(direction,0.5);
      const p = cylinder(g,m,at.x,at.y,at.z,r,direction.length());
      p.quaternion.setFromUnitVectors(vector(0,1,0),direction.normalize());
    }
    function hinge(g, name, x,y,z,tip,vertical='x',limits=[-0.52,0.52], horizontal='y',turnLimits=[-1.35,1.35]){
      const h = group(g,x,y,z);
      h.name = name;
      h.userData = {limb:'rover-part', rest:vector(...tip), control:{vertical,limits,horizontal,turnLimits}};
      pivots.push(h);
      return h;
    }
    // A visible pivot with contrasting bearing and trim.
    function bearing(g,x,y,z,r=0.3,axis='x'){
      cylinder(g,frame,x,y,z,r,0.29,r,axis);
      cylinder(g,trim,x,y,z,r*0.64,0.34,r*0.64,axis);
    }

    // Suspension rails, sealed underside and driving lights.
    shell(inner,frame,0,radius+0.2,0,width*0.89,0.56,length*0.9);
    shell(inner,bare,0,radius-0.06,0,width*0.54,0.29,length*0.67);
    const bodyY = deck-height/2;
    if(spec.shape==='pod'){
      oval(inner,panels,0,bodyY,0,width*0.52,height*0.66,front*0.98);
      oval(inner,glass,0,deck-0.18,front*0.22,width*0.4,height*0.58,front*0.61);
      shell(inner,trim,0,bodyY-0.26,0,width*0.9,0.2,length*0.82);
    }else if(spec.shape==='sled'){
      oval(inner,panels,0,bodyY,0,width*0.57,height*0.64,front*1.02);
      shell(inner,bare,0,bodyY-0.16,0,width*0.79,0.29,length*0.91);
      oval(inner,glass,0,deck-0.17,front*0.46,width*0.4,height*0.33,front*0.41);
    }else{
      shell(inner,panels,0,bodyY,0,width,height,length,0.29);
      if(spec.shape==='buggy'){
        shell(inner,glass,0,deck+0.17,0.17,width*0.78,0.75,length*0.46,0.24);
        for(const side of [-1,1]){
          bar(inner,trim,[side*width*0.43,deck,front*0.6],[side*width*0.43,deck+0.55,0.48],0.1);
          bar(inner,trim,[side*width*0.43,deck+0.55,0.48],[side*width*0.43,deck,-front*0.46],0.1);
        }
      }else if(spec.shape==='hauler'){
        shell(inner,trim,0,deck+0.26,-front*0.35,width*0.84,0.63,front*0.76,0.19);
        shell(inner,glass,0,deck+0.31,-front*0.11,width*0.73,0.38,0.13,0.06);
      }else if(spec.shape==='lab'){
        shell(inner,bare,0,deck+0.12,-0.21,width*0.8,0.44,length*0.68,0.18);
        shell(inner,glass,0,deck-0.19,front-0.03,width*0.65,0.44,0.13,0.06);
      }else{
        shell(inner,trim,0,deck-0.02,-front*0.17,width*0.88,0.36,length*0.68,0.14);
        shell(inner,glass,0,deck-0.21,front*0.78,width*0.75,0.46,front*0.35,0.13);
      }
    }
    for(const side of [-1,1]){
      const x = side*width/2;
      shell(inner,trim,x,bodyY-0.1,0,0.17,0.33,length*0.74,0.07);
      for(let i=0;i<5;i++) boxPart(inner,frame,x*1.045,bodyY-0.1,-front*0.37+i*0.19,0.08,0.17,0.08);
      shell(inner,bare,side*width*0.32,radius+0.25,front*0.99,0.65,0.31,0.38);
      shell(inner,lens,side*width*0.32,radius+0.27,front*1.066,0.46,0.15,0.09,0.04);
      boxPart(inner,tail,side*width*0.32,radius+0.31,-front*1.01,0.43,0.15,0.08);
    }
    shell(inner,frame,0,radius+0.04,front*1.015,width*0.94,0.31,0.31,0.1);
    shell(inner,frame,0,radius+0.04,-front*1.015,width*0.94,0.31,0.31,0.1);
    const bumper = spec.shape==='sled' || spec.shape==='pod';
    const grilleY = bumper ? radius+0.33 : bodyY;
    shell(inner,trim,0,grilleY,front*0.986,width*0.48,0.42,0.24,0.089);
    shell(inner,frame,0,grilleY,front*1.038,width*0.39,0.27,0.12,0.054);
    for(let i=-2;i<=2;i++){
      boxPart(inner,bare,i*width*0.061,grilleY,front*1.067,0.065,0.19,0.05);
    }
    if(!bumper){
      for(const side of [-1,1]){
        shell(inner,bare,side*width*0.388,bodyY+0.15,front*0.991,0.28,0.59,0.15,0.064);
        shell(inner,panels,side*width*0.36,deck-0.028,front*0.48,0.36,0.24,front*0.46,0.09);
        boxPart(inner,trim,side*width*0.44,bodyY-0.18,-front*0.95,0.14,0.57,0.2);
      }
    }

    const trackWidth = spec.wheels===3 ? 0.63 : 0.76;
    const tireProfile = [[0.48,-0.5],[0.78,-0.5],[0.89,-0.45],[0.98,-0.32],[1,-0.22],[1,0.22],
      [0.98,0.32],[0.89,0.45],[0.78,0.5],[0.48,0.5],[0.48,-0.5]]
      .map(([r,x])=>new THREE.Vector2(r*radius,x*trackWidth));
    const tireGeo = new THREE.LatheGeometry(tireProfile,28).rotateZ(Math.PI/2);
    const positions = spec.wheels===3 ? [-front*0.77,0,front*0.77] : [-front*0.68,front*0.68];
    for(const side of [-1,1]){
      const x = side*axle;
      if(spec.wheels===3){
        bar(inner,bare,[x,radius+0.05,positions[0]],[x,radius+0.54,0],0.15);
        bar(inner,bare,[x,radius+0.54,0],[x,radius+0.05,positions[2]],0.15);
        bearing(inner,x,radius+0.54,0,0.24);
      }
      for(const z of positions){
        bar(inner,bare,[x*0.66,radius+0.62,z*0.88],[x,radius,z],0.13);
        const spins = group(inner,x,radius,z);
        spins.name = "Wheel";
        wheels.push({spins,side});
        mesh(spins,tireGeo,rubber);
        cylinder(spins,bare,0,0,0,radius*0.54,trackWidth*1.13,radius*0.54,'x');
        cylinder(spins,frame,side*trackWidth*0.58,0,0,radius*0.43,0.12,radius*0.43,'x');
        // The light spoke and matching sidewall stripe make each revolution visible at playroom size.
        for(let i=0;i<3;i++){
          const angle = i*Math.PI*2/3, r = radius*0.33;
          const spoke = boxPart(spins,i===0?wheelMark:trim,side*trackWidth*0.72,Math.cos(angle)*r,
            Math.sin(angle)*r,0.09,radius*0.30,radius*0.13);
          spoke.rotation.x = angle;
        }
        boxPart(spins,wheelMark,side*trackWidth*0.518,radius*0.737,0,0.04,radius*0.23,radius*0.13);
        cylinder(spins,bare,side*trackWidth*0.76,0,0,radius*0.15,0.1,radius*0.15,'x');
        for(let i=0;i<16;i++){
          const a = i*Math.PI/8, r = radius-0.032;
          const pad = boxPart(spins,tread,0,Math.cos(a)*r,Math.sin(a)*r,trackWidth*0.9,0.065,radius*0.18);
          pad.rotation.x = a;
        }
        for(let i=0;i<5;i++){
          const a = i*Math.PI*0.4;
          cylinder(spins,frame,side*trackWidth*0.645,Math.cos(a)*radius*0.3,Math.sin(a)*radius*0.3,0.055,0.065,0.055,'x');
        }
      }
    }

    function cameraHead(x,y,z,turret=false){
      cylinder(inner,bare,x,y+0.1,z,0.35,0.23);
      cylinder(inner,frame,x,y+0.35,z,0.2,0.51);
      cylinder(inner,trim,x,y+0.34,z,0.22,0.12);
      const g = hinge(inner,turret?'Camera turret':'Camera',x,y+0.58,z,[0,0.27,0.51],
        'x',[-0.6,0.55],'y',turret ? null : [-1.45,1.45]);
      const w = turret ? 1.6 : 1.14;
      if(turret) cylinder(g,trim,0,0,0,0.65,0.23);
      shell(g,panels,0,0.26,0,w,0.74,0.86,0.22);
      shell(g,glass,0,0.26,0.43,w*0.85,0.48,0.2,0.14);
      const lenses = turret ? [-0.38,0.38] : [0];
      for(const x of lenses){
        cylinder(g,bare,x,0.27,0.56,0.245,0.24,0.26,'z');
        cylinder(g,lens,x,0.27,0.69,0.17,0.055,0.17,'z');
        oval(g,glass,x,0.27,0.73,0.076,0.076,0.035);
      }
    }
    function antenna(dish){
      const x = dish ? 0 : -width*0.32, z = -front*0.54;
      bearing(inner,x,deck+0.16,z,0.31,'y');
      const h = hinge(inner,dish?'Dish antenna':'Whip antenna',x,deck+0.32,z,dish?[0,0.86,0.31]:[0,1.45,0],
        'x',dish?[-0.5,0.6]:[-0.43,0.43],dish?'y':'z',dish?null:[-0.46,0.46]);
      if(dish){
        bar(h,bare,[0,0,0],[0,0.84,0],0.125);
        const plate = group(h,0,0.96,0.08); plate.rotation.x = -0.23;
        const dishShape = [[0,-0.26],[0.32,-0.22],[0.61,-0.11],[0.86,0.09],[0.93,0.21],
          [0.9,0.23],[0.8,0.12],[0.57,0],[0.3,-0.1],[0,-0.14]].map(p=>new THREE.Vector2(...p));
        mesh(plate,new THREE.LatheGeometry(dishShape,36).rotateX(Math.PI/2),trim);
        for(const side of [-1,1]) bar(plate,bare,[side*0.71,0,0.08],[0,0,0.54],0.045);
        oval(plate,lens,0,0,0.52,0.12,0.12,0.15);
      }else{
        cylinder(h,bare,0,0.54,0,0.095,1.2,0.058);
        cylinder(h,trim,0,0.1,0,0.2,0.3,0.14);
        oval(h,lens,0,1.24,0,0.16,0.16,0.16);
      }
    }
    function sensor(scanPanel=false){
      const z = scanPanel ? -front*0.22 : front*0.51;
      const x = scanPanel ? 0 : width*0.25;
      cylinder(inner,frame,x,deck+0.24,z,0.16,0.51);
      const g = hinge(inner,scanPanel?'Radar panel':'Sensor',x,deck+0.52,z,[0,0.24,0.24],
        'x',[-0.47,0.51],'y',null);
      if(scanPanel){
        shell(g,bare,0,0.54,0,2.25,0.93,0.25,0.13);
        shell(g,glass,0,0.54,0.13,2.04,0.79,0.14,0.09);
        for(let i=-3;i<=3;i++) boxPart(g,i%2===0?lens:frame,i*0.275,0.53,0.23,0.08,0.51,0.038);
      }else{
        cylinder(g,frame,0,0.24,0,0.39,0.46);
        cylinder(g,lens,0,0.28,0,0.4,0.14);
        cylinder(g,trim,0,0.52,0,0.4,0.13);
      }
    }
    function swingArm(tool){
      const isClaw = tool==='claw';
      const x = isClaw ? 0 : width*0.14;
      bearing(inner,x,deck-0.39,front*0.79,0.3);
      const upper = hinge(inner,tool==='drill'?'Drill arm':'Collector arm',x,deck-0.39,front*0.79,[0,0.24,0.76],
        'x',[-0.38,0.37],'y',[-0.42,0.42]);
      shell(upper,panels,0,0.24,0.49,0.6,0.53,1.36,0.16).rotation.x = -0.44;
      bar(upper,bare,[-0.32,0,0],[-0.32,0.48,0.96],0.085);
      bearing(upper,0,0.49,1.04,0.25);
      const lower = hinge(upper,tool==='drill'?'Drill joint':'Collector elbow',0,0.49,1.04,[0,-0.42,0.46],
        'x',[-0.46,0.39],null);
      shell(lower,trim,0,-0.3,0.36,0.48,0.4,1.03,0.15).rotation.x = 0.66;
      bar(lower,bare,[0.27,0,0],[0.27,-0.55,0.69],0.073);
      bearing(lower,0,-0.55,0.69,0.23);
      const name = isClaw?'Rock grabber':tool==='drill'?'Sample drill':'Sand scoop';
      const head = hinge(lower,name,0,-0.55,0.69,[0,-0.25,0.43],'x',[-0.45,0.46],'y',[-0.28,0.28]);
      if(isClaw){
        // Two separated padded jaws make the opening easy to see.
        shell(head,bare,0,0,0.2,0.83,0.42,0.46,0.09);
        for(const side of [-1,1]){
          const jaw = hinge(head,'Grabber jaw',side*0.34,0,0.4,[0,-0.12,0.28],'x',[-0.28,0.35],'y',[-0.6,0.6]);
          bar(jaw,trim,[0,0,0],[side*0.16,-0.18,0.34],0.13);
          bar(jaw,frame,[side*0.16,-0.18,0.34],[0,-0.3,0.6],0.12);
        }
      }else if(tool==='drill'){
        cylinder(head,frame,0,0.1,0.24,0.37,0.42);
        cylinder(head,bare,0,-0.22,0.24,0.19,0.46,0.26);
        const coil = [];
        for(let i=0;i<=38;i++){
          const t = i/38, a=t*Math.PI*5;
          coil.push(vector(Math.cos(a)*0.225, -0.08-0.46*t, 0.24+Math.sin(a)*0.225));
        }
        mesh(head,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil),36,0.057,6,false),trim);
        cylinder(head,bare,0,-0.49,0.24,0.035,0.16,0.19);
      }else{
        const w = 1.65;
        shell(head,bare,0,-0.33,0.38,w,0.2,0.91,0.08);
        shell(head,trim,0,-0.13,0.08,w,0.58,0.18,0.075);
        for(const side of [-1,1]) shell(head,trim,side*w*0.46,-0.14,0.4,0.15,0.5,0.82,0.06);
        for(let t=-2;t<=2;t++) boxPart(head,frame,t*0.29,-0.34,0.91,0.16,0.12,0.23);
      }
    }
    function solar(){
      for(const s of [-1,1]){
        bearing(inner,s*width*0.44,deck+0.18,-0.42,0.24,'z');
        const wing = hinge(inner,'Solar panel',s*width*0.47,deck+0.2,-0.42,[s*0.99,0,0],
          'z',s>0?[-0.05,1.18]:[-1.18,0.05],'y',[-0.19,0.19]);
        shell(wing,bare,s*0.95,0,0,1.81,0.16,2.24,0.07);
        shell(wing,cells,s*0.95,0.09,0,1.67,0.08,2.09,0.035);
        for(let x=0;x<5;x++) boxPart(wing,trim,s*(0.28+x*0.33),0.14,0,0.023,0.023,2.01);
        for(let z=-2;z<=2;z++) boxPart(wing,trim,s*0.95,0.14,z*0.37,1.62,0.023,0.023);
      }
    }
    function collector(sifter){
      const z = sifter ? 0.14 : -front*0.73;
      bearing(inner,0,deck+0.1,z,0.28);
      const bed = hinge(inner,sifter?'Sand sifter':'Sample bed',0,deck+0.1,z,[0,0.21,sifter?0.93:1.26],
        'x',[-0.83,0.12],null);
      const l = sifter ? 1.55 : 2.45;
      shell(bed,bare,0,0.18,l*0.43,width*0.91,0.21,l,0.1);
      for(const side of [-1,1]){
        shell(bed,trim,side*width*0.4,0.39,l*0.43,0.2,0.5,l,0.09);
      }
      shell(bed,trim,0,0.4,l*0.92,width*0.85,0.46,0.17,0.07);
      for(let i=-2;i<=2;i++) boxPart(bed,frame,i*width*0.16,0.31,l*0.43,0.08,0.065,l*0.8);
      if(!sifter){
        for(const [x,z,s] of [[-0.61,0.63,0.37],[0.47,0.87,0.44],[0,1.52,0.35]]){
          mesh(bed,new THREE.DodecahedronGeometry(s,0),x>0?frame:panels,x,0.52,z).rotation.set(z,0.8,x);
        }
      }
    }
    function brush(){
      const g = hinge(inner,'Dust brush mount',0,radius+0.36,front*0.95,[0,-0.22,0.39],'x',[-0.48,0.3],null);
      for(const side of [-1,1]) bar(g,bare,[side*width*0.36,0,0],[side*width*0.36,-0.22,0.48],0.13);
      const b = hinge(g,'Dust brush',0,-0.22,0.48,[0,0,0.25],'x',null,null);
      cylinder(b,trim,0,0,0,0.35,width*0.78,0.35,'x');
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        boxPart(b,frame,0,Math.cos(a)*0.35,Math.sin(a)*0.35,width*0.73,0.13,0.087).rotation.x=a;
      }
      detail.push(b);
    }
    function telescope(){
      cylinder(inner,trim,0,deck+0.24,-0.53,0.48,0.5);
      const g = hinge(inner,'Telescope',0,deck+0.52,-0.53,[0,0.42,0.98],'x',[-1,0.44],'y',null);
      bearing(g,0,0.36,0,0.35);
      cylinder(g,panels,0,0.46,0.34,0.35,1.79,0.48,'z');
      cylinder(g,bare,0,0.46,1.25,0.49,0.23,0.48,'z');
      cylinder(g,lens,0,0.46,1.39,0.36,0.06,0.36,'z');
      oval(g,glass,0,0.46,1.435,0.13,0.13,0.048);
    }
    function tanks(){
      const g = hinge(inner,'Sample rack',0,deck+0.21,-0.55,[0,0.91,0],'x',[-0.42,0.42],'y',[-0.8,0.8]);
      shell(g,bare,0,0,0,width*0.7,0.31,1.1,0.1);
      for(let i=-1;i<=1;i++){
        const x=i*0.72;
        cylinder(g,glass,x,0.68,0,0.26,1.22);
        cylinder(g,lens,x,0.54,0,0.267,0.32);
        cylinder(g,trim,x,1.35,0,0.28,0.22);
      }
    }
    function beacon(){
      const g = hinge(inner,'Rescue light',0,deck+0.54,-0.74,[0,0.17,0.22],'x',[-0.3,0.3],'y',[-1.1,1.1]);
      shell(g,frame,0,0,0,width*0.71,0.2,0.66,0.07);
      shell(g,lens,0,0.24,0,width*0.66,0.35,0.58,0.13);
      for(const s of [-1,1]) shell(g,trim,s*width*0.33,0.22,0,0.16,0.38,0.48,0.075);
    }
    const equipment = {
      turret:()=>cameraHead(0,deck+0.63,0.15,true),
      camera:()=>cameraHead(width*0.29,deck+0.25,-front*0.38),
      whip:()=>antenna(false), dish:()=>antenna(true), sensor:()=>sensor(false), radar:()=>sensor(true),
      scoop:()=>swingArm('scoop'), claw:()=>swingArm('claw'), drill:()=>swingArm('drill'),
      solar, bed:()=>collector(false), sifter:()=>collector(true), brush, telescope, tanks, beacon,
    };
    spec.tools.forEach(name=>equipment[name]());

    // Combine fixed pieces of the same material at each joint. Keep the joint hierarchy for touch and animation.
    const geometry = new Set();
    inner.traverse(o=>{ if(o.isMesh) geometry.add(o.geometry); });
    inner.traverse(o=>{ if(o.isGroup) mergePanels(o); });
    geometry.forEach(g=>g.dispose());
    const pitch = 113+specs.indexOf(spec)*9;
    return {
      inner, limbs:pivots, zones:{body:[panels],joints:[frame],parts:[trim,bare]},
      mid:new THREE.Box3().setFromObject(inner).getCenter(new THREE.Vector3()).y, turned:0.63,
      cloneModel:()=>create(spec),
      disposeModel(){
        inner.traverse(o=>{ if(o.isMesh) o.geometry.dispose(); });
        materials.forEach(m=>m.dispose());
      },
      drive:{pace:spec.pace,beat:0.83,step:['triangle',[[pitch,pitch*0.84,0,0.12],[pitch*2,pitch*1.65,0.025,0.065]]],
        say:[1,0.95,[spec.name+' ready to roll!','Let’s explore the surface!']]},
      roll(distance,turn=0){
        wheels.forEach(({spins,side})=>{
          spins.rotation.x = (spins.rotation.x+(distance-side*turn*axle)/radius)%(Math.PI*2);
        });
        detail.forEach(o=>{ o.rotation.x = (o.rotation.x+distance*0.9)%(Math.PI*2); });
      },
    };
  }
  // All meshes use vertex positions and normals only. Raycasting identifies the parent joint.
  function mergePanels(parent){
    const materials = new Map();
    for(const child of parent.children){
      if(!child.isMesh) continue;
      if(!materials.has(child.material)) materials.set(child.material,[]);
      materials.get(child.material).push(child);
    }
    for(const [material,children] of materials){
      const count = children.reduce((n,m)=>n+(m.geometry.index?.count ?? m.geometry.attributes.position.count),0);
      const positions = new Float32Array(count*3), normals = new Float32Array(count*3);
      const normal = new THREE.Matrix3(), p = new THREE.Vector3(), n = new THREE.Vector3();
      let offset = 0;
      for(const m of children){
        const {position,normal:source} = m.geometry.attributes, index = m.geometry.index;
        m.updateMatrix(); normal.getNormalMatrix(m.matrix);
        for(let i=0;i<(index?.count ?? position.count);i++){
          const at = index ? index.getX(i) : i;
          p.fromBufferAttribute(position,at).applyMatrix4(m.matrix).toArray(positions,offset);
          n.fromBufferAttribute(source,at).applyNormalMatrix(normal).toArray(normals,offset);
          offset+=3;
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(positions,3));
      g.setAttribute('normal',new THREE.BufferAttribute(normals,3));
      const combined = new THREE.Mesh(g,material);
      combined.castShadow = true;
      parent.remove(...children);
      parent.add(combined);
    }
  }
  return Object.fromEntries(specs.map(spec=>[spec.id,()=>create(spec)]));
})();
