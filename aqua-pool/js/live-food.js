// The same shapes seen in the jars swim through the water after a drop.
const AquaLiveFood = (() => {
  const T = THREE;
  const oval = new T.SphereGeometry(1,12,8);
  const colours = ['#fa9767','#ffbb90','#dc684a','#782638','#db7466','#a6474e','#211717'];
  const surfaces = colours.map(color=>new T.MeshStandardMaterial({color,roughness:0.46}));

  function part(parent,colour,x,y,z,width,depth,height){
    const mesh = new T.Mesh(oval,surfaces[colour]);
    mesh.position.set(x,y,z);
    mesh.scale.set(width,depth,height);
    parent.add(mesh);
    return mesh;
  }

  function shrimp(mesh){
    part(mesh,1,6,0,1.3,4.9,2.1,2.5);
    const tail = new T.Group();
    const legs = [];
    mesh.add(tail);
    for(let i=0;i<6;i++){
      const t = i/5;
      part(tail,i%2,-i*2.15+3,0,-t*t*4.3,2.3-t*0.9,2.3-t*1.1,2.25-t*1.18);
    }
    for(const side of [-1,1]){
      part(mesh,6,8.2,side*1.72,2.1,0.65,0.58,0.63);
      part(tail,2,-9.6,side*1.2,-4.5,2.65,1.1,0.65).rotation.z = side*0.38;
      const antenna = part(mesh,2,11,side*1.6,2.6,4.9,0.22,0.2);
      antenna.rotation.z = side*0.23;
      antenna.rotation.y = -0.22;
      for(let i=0;i<4;i++) legs.push(part(mesh,2,4-i*2.0,side*1.62,-1.7,1.43,0.24,0.22));
    }
    return time=>{
      tail.rotation.y = Math.sin(time*8)*0.46;
      tail.rotation.z = Math.cos(time*8)*0.12;
      legs.forEach((leg,i)=>{
        leg.rotation.y = -0.76+Math.sin(time*12.8+i*0.7)*0.52;
        leg.rotation.z = Math.cos(time*12.8+i*0.7)*0.26;
      });
    };
  }

  function worm(mesh){
    const pieces = Array.from({length:13},(_,i)=>part(mesh,i%3+3,(i-6)*1.65,0,0,1.65,1.3,1.3));
    return time=>{
      pieces.forEach((piece,i)=>{
        const wave = time*7+i*0.54;
        piece.position.z = Math.sin(wave)*2.65;
        piece.position.y = Math.sin(wave+1.35)*0.75;
        piece.rotation.y = -Math.cos(wave)*0.63;
      });
    };
  }

  let driedMaterial;
  const driedShape = new T.PlaneGeometry(24,16);
  function makeDriedFlake(){
    const flake = new T.Group();
    const body = part(flake,2,0,0,0,9,.9,4.2);
    const skin = part(flake,0,1,0,1.5,6.7,1.05,3.8);
    if(location.protocol!=='file:'){
      if(!driedMaterial){
        driedMaterial = new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,alphaTest:.16});
        new T.TextureLoader().load('assets/dried-fish-flake.webp',texture=>{
          texture.encoding = T.sRGBEncoding;
          driedMaterial.map = texture;
          driedMaterial.needsUpdate = true;
        });
      }
      const photo = new T.Mesh(driedShape,driedMaterial);
      photo.rotation.x = Math.PI/2;
      // Only show the textured face once its artwork has loaded.
      flake.add(photo);
      const animate = ()=>{
        photo.visible = Boolean(driedMaterial.map);
        body.visible = skin.visible = !photo.visible;
      };
      animate();
      return {mesh:flake,animate};
    }
    return {mesh:flake,animate:()=>{}};
  }

  return {
    make(kind){
      if(kind===2) return makeDriedFlake();
      const mesh = new T.Group();
      const animate = kind===0 ? shrimp(mesh) : worm(mesh);
      animate(0);
      return {mesh,animate};
    },
  };
})();
