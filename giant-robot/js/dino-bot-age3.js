// Age 3 uses the supplied, textured Dino Bot model. The existing game drives its joints.
const DinoBotAge3 = (() => {
  const T = THREE;
  const url = new URL('../assets/dino-bot-data.js', document.currentScript.src);
  let loading, asset;
  const vector = (x,y,z) => new T.Vector3(x,y,z);
  const smooth = T.MathUtils.smoothstep;

  function load() {
    if (loading) return loading;
    loading = new Promise((resolve,reject) => {
      const script = document.createElement('script');
      script.src = url.href;
      script.onload = resolve;
      script.onerror = () => { script.remove(); reject(new Error('Dino Bot asset unavailable')); };
      document.head.append(script);
    }).then(prepare).catch(error => {
      loading = null;
      throw error;
    });
    return loading;
  }

  // This bundled GLB contains one indexed mesh and one embedded colour texture.
  async function prepare() {
    const bytes = Uint8Array.from(atob(DINO_SOURCE.encoded), value => value.charCodeAt(0));
    const header = new DataView(bytes.buffer);
    const jsonSize = header.getUint32(12,true);
    const descriptor = JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+jsonSize)));
    const {accessors,bufferViews,images,materials,meshes} = descriptor;
    const mesh = meshes[0].primitives[0];
    function read(index,Type,width) {
      const accessor = accessors[index];
      const view = bufferViews[accessor.bufferView];
      return new Type(bytes.buffer,28+jsonSize+view.byteOffset+accessor.byteOffset,accessor.count*width);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position',new T.BufferAttribute(read(mesh.attributes.POSITION,Float32Array,3),3));
    geometry.setAttribute('normal',new T.BufferAttribute(read(mesh.attributes.NORMAL,Float32Array,3),3));
    geometry.setAttribute('uv',new T.BufferAttribute(read(mesh.attributes.TEXCOORD_0,Float32Array,2),2));
    geometry.setIndex(new T.BufferAttribute(Uint16Array.from(read(mesh.indices,Uint32Array,1)),1));
    geometry.computeBoundingSphere();
    geometry.boundingSphere.radius *= 1.3; // allow space for the moving limbs
    const image = new Image();
    image.src = images[0].uri;
    await image.decode();
    const map = new T.Texture(image);
    map.encoding = T.sRGBEncoding;
    map.flipY = false;
    map.anisotropy = 4;
    map.needsUpdate = true;
    const {metallicFactor:metalness,roughnessFactor:roughness} = materials[mesh.material].pbrMetallicRoughness;
    const material = new T.MeshStandardMaterial({map,metalness,roughness,side:T.DoubleSide,envMapIntensity:0.7});
    const decoration = new T.Group();
    addFace(decoration,new T.Mesh(geometry,material));
    addCrest(decoration);
    asset = {geometry,material,decoration};
  }

  function crestTexture() {
    const canvas=document.createElement('canvas'); canvas.width=canvas.height=128;
    const paint=canvas.getContext('2d');
    paint.fillStyle='#f57b15'; paint.fillRect(0,0,128,128);
    for(let i=0;i<57;i++) {
      const x=(i*41.61)%128,y=(i*29.73)%128;
      paint.strokeStyle=i%4===0?'#a64420':'#ffd193';
      paint.globalAlpha=i%4===0?0.34:0.57;
      paint.lineWidth=0.6+(i%3)*0.26;
      paint.beginPath(); paint.moveTo(x,y); paint.lineTo(x+5+(i*7)%27,y+((i*9)%19-9)); paint.stroke();
    }
    const texture=new T.CanvasTexture(canvas);
    texture.encoding=T.sRGBEncoding;
    texture.wrapS=texture.wrapT=T.RepeatWrapping;
    return texture;
  }

  function addCrest(model) {
    const finishes=[new T.MeshPhongMaterial({map:crestTexture(),emissive:0x3a1100,specular:0xffffff,shininess:106,side:T.DoubleSide}),
      new T.MeshPhongMaterial({color:0x1f0a02,specular:0x2a1a0e,shininess:40,side:T.DoubleSide})];
    for(const [index,source] of DINO_SOURCE.ornament.entries()) {
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(source.position,3));
      geometry.setAttribute('uv',new T.Float32BufferAttribute(source.uv,2));
      geometry.setIndex(source.indices);
      const surface=geometry.toNonIndexed(); geometry.dispose(); surface.computeVertexNormals();
      const crest=new T.Mesh(surface,finishes[index]); crest.castShadow=true;
      model.add(crest);
    }
  }

  function addFace(model,mesh) {
    const vector=(x,y,z)=>new T.Vector3(x,y,z);
    const lens=(color,glow=0)=>new T.MeshPhongMaterial({color,emissive:glow,shininess:84});
    const shell=lens(0xdde5dc,0x161713), amber=lens(0xb83c00), black=lens(0x020304), rim=lens(0x10161a);
    function socket(target,direction,lift) {
      const normal=direction.normalize();
      const ray=new T.Raycaster(target.clone().addScaledVector(normal,0.4),normal.clone().negate());
      const hit=ray.intersectObject(mesh)[0];
      const group=new T.Group();
      group.position.copy(hit?hit.point:target).addScaledVector(normal,lift);
      group.quaternion.setFromUnitVectors(vector(0,0,1),normal);
      model.add(group);
      return group;
    }
    function sphere(group,radius,material,z,depth,x=0,y=0) {
      const piece=new T.Mesh(new T.SphereGeometry(radius,24,18),material);
      piece.position.set(x,y,z); piece.scale.z=depth; group.add(piece);
    }
    for(const side of [-1,1]) {
      const eye=socket(vector(side*0.03,0.945,0.29),vector(side*0.72,0.18,0.67),0.003);
      eye.scale.setScalar(0.65);
      sphere(eye,0.024,shell,0,0.75);
      eye.add(new T.Mesh(new T.TorusGeometry(0.025,0.005,10,32),rim));
      sphere(eye,0.013,amber,0.012,0.6);
      sphere(eye,0.007,black,0.0185,0.6);
      sphere(eye,0.0022,shell,0.0218,1,0.0028,0.0032);
      const nostril=socket(vector(0.014+side*0.011,0.915,0.357),vector(side*0.12,0.82,0.56),0.0015);
      nostril.add(new T.Mesh(new T.TorusGeometry(0.0052,0.002,10,24),rim));
      const cavity=new T.Mesh(new T.CircleGeometry(0.0052,24),new T.MeshBasicMaterial({color:0}));
      cavity.position.z=0.0005; nostril.add(cavity);
    }
  }

  function makeRig(model) {
    const bones = [], limbs = [], lookup = {};
    function add(name,kind,parent,x,y,z,tip) {
      const bone = new T.Bone();
      const at = vector(x,y,z);
      bone.position.copy(at);
      if (parent) bone.position.sub(parent.at);
      (parent?.bone || model).add(bone);
      const entry = {index:bones.length,bone,at};
      lookup[name] = entry;
      bones.push(bone);
      if (kind) {
        bone.userData = {limb:kind,rest:vector(...tip),base:bone.position.clone()};
        limbs.push(bone);
      }
      return entry;
    }
    const trunk = add('trunk',null,null,0,0,0);
    add('head','head',trunk,0,0.811,0.173,[0,0.12,0.11]);
    add('tail','tail',trunk,0,0.45,0.063,[0,-0.1,-0.28]);
    for (const side of [-1,1]) {
      const shoulder = add('arm'+side,'arm',trunk,side*0.181,0.741,0.15,[side*0.065,-0.2,0.015]);
      const elbow = add('elbow'+side,'elbow',shoulder,side*0.245,0.615,0.148,[side*0.001,-0.13,0.035]);
      add('wrist'+side,'wrist',elbow,side*0.248,0.477,0.197,[-side*0.016,-0.05,0.018]);
      const hip = add('leg'+side,'leg',trunk,side*0.103,0.448,0.186,[side*0.025,-0.37,-0.025]);
      add('knee'+side,'knee',hip,side*0.116,0.254,0.174,[side*0.018,-0.22,0.004]);
    }
    return {bones,limbs,lookup};
  }

  const shoulderSeam = 0.72;

  function separateArms(geometry) {
    const positions = geometry.attributes.position;
    const edges = geometry.index.array;
    const groups = Uint32Array.from({length:positions.count},(_,i)=>i);
    const seamVertices = new Map();

    function root(i) {
      while (i!==groups[i]) {
        groups[i] = groups[groups[i]];
        i = groups[i];
      }
      return i;
    }

    function connect(a,b) {
      if (positions.getY(a)<=shoulderSeam && positions.getY(b)<=shoulderSeam) {
        groups[root(a)] = root(b);
      }
    }

    // Weld duplicate vertices across texture seams. Below the shoulder, each
    // arm is a separate surface from the flank and thigh beside it.
    for (let i=0;i<positions.count;i++) {
      if (positions.getY(i)>shoulderSeam) continue;
      const key = [positions.getX(i),positions.getY(i),positions.getZ(i)]
        .map(value=>Math.round(value*1e6)).join('/');
      if (seamVertices.has(key)) connect(i,seamVertices.get(key));
      else seamVertices.set(key,i);
    }
    for (let i=0;i<edges.length;i+=3) {
      connect(edges[i],edges[i+1]);
      connect(edges[i+1],edges[i+2]);
      connect(edges[i+2],edges[i]);
    }

    function nearestGroup(x,y,z) {
      let nearest = 0, distance = Infinity;
      for (let i=0;i<positions.count;i++) {
        const delta = (positions.getX(i)-x)**2+(positions.getY(i)-y)**2+(positions.getZ(i)-z)**2;
        if (delta<distance) { nearest = i; distance = delta; }
      }
      return root(nearest);
    }
    const forearms = new Set([-1,1].map(side=>nearestGroup(side*0.235,0.42,0.215)));
    const torso = nearestGroup(0,0.53,0.235);
    return Uint8Array.from(groups,(_,i)=>{
      if (positions.getY(i)>shoulderSeam) return 0;
      const surface = root(i);
      if (forearms.has(surface)) return 1;
      // Small disconnected bolts and trim follow the lower arm they sit on.
      return Number(surface!==torso && Math.abs(positions.getX(i))>0.18
        && positions.getY(i)>0.395 && positions.getZ(i)>0.075);
    });
  }

  function applyWeights(geometry,lookup) {
    if (geometry.hasAttribute('skinIndex')) return;
    const points = geometry.attributes.position;
    const arms = separateArms(geometry);
    const indices = new Uint16Array(points.count*4);
    const weights = new Float32Array(points.count*4);
    for (let i=0;i<points.count;i++) {
      const x = points.getX(i), y = points.getY(i), z = points.getZ(i), ax = Math.abs(x);
      const side = x<0 ? -1 : 1;
      const head = smooth(y,0.789,0.867);
      const tail = (1-head)*(1-smooth(z,-0.114,0.105))*(1-smooth(y,0.49,0.60));
      const shoulder = smooth(ax,0.12,0.22);
      const arm = (1-head-tail)*T.MathUtils.lerp(arms[i],shoulder,smooth(y,0.685,shoulderSeam));
      const leg = (1-head-tail-arm)*(1-smooth(y,0.377,0.488));
      const elbow = 1-smooth(y,0.57,0.654);
      const wrist = 1-smooth(y,0.458,0.495);
      const knee = 1-smooth(y,0.214,0.278);
      const influences = [
        ['head',head],['tail',tail],['trunk',1-head-tail-arm-leg],
        ['arm'+side,arm*(1-elbow)],['elbow'+side,arm*elbow*(1-wrist)],['wrist'+side,arm*elbow*wrist],
        ['leg'+side,leg*(1-knee)],['knee'+side,leg*knee]
      ].sort((a,b)=>b[1]-a[1]).slice(0,4);
      const total = influences.reduce((sum,entry)=>sum+entry[1],0);
      influences.forEach(([name,weight],slot)=>{
        indices[i*4+slot] = lookup[name].index;
        weights[i*4+slot] = weight/total;
      });
    }
    geometry.setAttribute('skinIndex',new T.BufferAttribute(indices,4));
    geometry.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
  }

  function create() {
    const inner = new T.Group(), model = new T.Group();
    model.scale.setScalar(9.35);
    model.position.z = -1.45;
    inner.add(model);
    const {bones,limbs,lookup} = makeRig(model);
    const {geometry} = asset;
    applyWeights(geometry,lookup);

    // Recolour the painted regions while preserving their texture and shading.
    const zones = {}, tints = {};
    for (const [zone,swatch] of Object.entries({body:0x579275,joints:0x303639,parts:0xadb7b7})) {
      zones[zone] = [{color:new T.Color(swatch)}];
      tints[zone] = {value:new T.Vector4(0,0,0,0)};
    }
    const material = asset.material.clone();
    material.onBeforeCompile = shader => {
      for (const zone of Object.keys(tints)) shader.uniforms['dino'+zone] = tints[zone];
      shader.fragmentShader = 'uniform vec4 dinobody, dinojoints, dinoparts;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <encodings_fragment>', 'gl_FragColor = LinearTosRGB(gl_FragColor);');
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
        #include <map_fragment>
        #ifdef USE_MAP
          vec3 paint = sampledDiffuseColor.rgb;
          float light = dot(paint, vec3(0.2126,0.7152,0.0722));
          float green = smoothstep(0.008,0.055,paint.g-paint.r)*smoothstep(0.004,0.04,paint.g-paint.b);
          float metal = 1.0-smoothstep(0.015,0.135,max(paint.r,max(paint.g,paint.b))-min(paint.r,min(paint.g,paint.b)));
          float part = smoothstep(0.075,0.24,light);
          float relief = light*1.5+0.10;
          diffuseColor.rgb = mix(diffuseColor.rgb,dinobody.rgb*relief,green*dinobody.a);
          diffuseColor.rgb = mix(diffuseColor.rgb,dinojoints.rgb*relief,metal*(1.0-green)*(1.0-part)*dinojoints.a);
          diffuseColor.rgb = mix(diffuseColor.rgb,dinoparts.rgb*relief,metal*(1.0-green)*part*dinoparts.a);
        #endif`);
    };
    const mesh = new T.SkinnedMesh(geometry,material);
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    model.add(mesh);
    model.updateMatrixWorld(true);
    mesh.bind(new T.Skeleton(bones));

    const face = asset.decoration.clone(true);
    face.position.copy(lookup.head.at).negate();
    lookup.head.bone.add(face);
    const drop = settleDinoStance(model,limbs);
    function hitLimb(hit) {
      if (hit.object!==mesh || !hit.face) return null;
      const totals = new Float32Array(bones.length);
      for (const point of [hit.face.a,hit.face.b,hit.face.c]) {
        for (let i=0;i<4;i++) {
          totals[geometry.attributes.skinIndex.array[point*4+i]] += geometry.attributes.skinWeight.array[point*4+i];
        }
      }
      const bone = bones[totals.indexOf(Math.max(...totals))];
      return bone.userData.limb ? bone : null;
    }
    const tint = new T.Color();
    function setPaint(zone,paint) {
      if (paint) tint.set(paint);
      tints[zone].value.set(tint.r,tint.g,tint.b,paint ? 1 : 0);
    }
    function flex() {
      for (const side of [-1,1]) {
        const swivel = name => lookup[name+side].bone.rotation;
        swivel('elbow').x = -Math.abs(swivel('arm').x)*0.62-Math.abs(swivel('arm').z)*0.18;
        swivel('wrist').x = Math.abs(swivel('elbow').x)*0.25;
        const leg = lookup['leg'+side].bone, knee = lookup['knee'+side].bone;
        knee.rotation.x = knee.userData.restPitch+Math.max(0,leg.userData.restPitch-leg.rotation.x)*0.75;
      }
    }
    return {inner,limbs,zones,mid:4.9-drop,turned:0.43,hitLimb,setPaint,flex,
      cloneModel:create,disposeModel:()=>{ mesh.skeleton.dispose(); material.dispose(); }};
  }
  return {load,create};
})();
