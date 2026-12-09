
export function createWorld(THREE, scene) {
  const colliders = [];
  const materials = {};

  // Procedural texture generator
  function makeTexture(type, base, detail) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;

    const ctx = canvas.getContext('2d');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);

    if(type === 'asphalt') {
      for(let i=0;i<18000;i++) {
        const v=Math.random()*45;
        ctx.fillStyle=`rgba(${v},${v},${v},${Math.random()*.5})`;
        ctx.fillRect(Math.random()*512,Math.random()*512,2,2);
      }

      for(let i=0;i<30;i++) {
        ctx.strokeStyle='rgba(10,10,10,.25)';
        ctx.lineWidth=Math.random()*2;
        ctx.beginPath();
        const x=Math.random()*512;
        const y=Math.random()*512;
        ctx.moveTo(x,y);
        ctx.lineTo(x+Math.random()*50,y+Math.random()*50);
        ctx.stroke();
      }
    }

    if(type === 'concrete') {
      for(let i=0;i<12000;i++) {
        const v=Math.random()*60;
        ctx.fillStyle=`rgba(${v},${v},${v},.15)`;
        ctx.fillRect(Math.random()*512,Math.random()*512,3,3);
      }

      for(let i=0;i<20;i++) {
        ctx.strokeStyle='rgba(20,20,20,.15)';
        ctx.beginPath();
        ctx.moveTo(Math.random()*512,Math.random()*512);
        ctx.lineTo(Math.random()*512,Math.random()*512);
        ctx.stroke();
      }
    }

    if(type === 'building') {
      ctx.fillStyle=base;
      ctx.fillRect(0,0,512,512);

      const rows=8;
      const cols=5;
      const cellW=512/cols;
      const cellH=512/rows;

      for(let y=0;y<rows;y++) {
        for(let x=0;x<cols;x++) {
          const px=x*cellW+18;
          const py=y*cellH+12;

          ctx.fillStyle='#252d32';
          ctx.fillRect(px,py,cellW-36,cellH-24);

          const lit=Math.random()>.55;

          ctx.fillStyle=lit
            ? ['#b7a77d','#8c957d','#d1b990'][Math.floor(Math.random()*3)]
            : '#26343a';

          ctx.fillRect(px+4,py+4,cellW-44,cellH-32);

          ctx.strokeStyle='#454c4d';
          ctx.lineWidth=5;
          ctx.strokeRect(px,py,cellW-36,cellH-24);
        }
      }

      // Concrete facade divisions
      ctx.strokeStyle='rgba(10,12,12,.45)';
      ctx.lineWidth=8;

      for(let y=0;y<=512;y+=64) {
        ctx.beginPath();
        ctx.moveTo(0,y);
        ctx.lineTo(512,y);
        ctx.stroke();
      }

      for(let i=0;i<900;i++) {
        ctx.fillStyle='rgba(0,0,0,.07)';
        ctx.fillRect(Math.random()*512,Math.random()*512,2,3);
      }
    }

    if(type === 'sidewalk') {
      for(let y=0;y<512;y+=64) {
        for(let x=0;x<512;x+=128) {
          ctx.strokeStyle='rgba(20,20,20,.2)';
          ctx.lineWidth=2;
          ctx.strokeRect(x,y,128,64);
        }
      }

      for(let i=0;i<5000;i++) {
        ctx.fillStyle='rgba(20,20,20,.08)';
        ctx.fillRect(Math.random()*512,Math.random()*512,2,2);
      }
    }

    const texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.wrapS=THREE.RepeatWrapping;
    texture.wrapT=THREE.RepeatWrapping;
    texture.anisotropy=8;

    return texture;
  }

  const asphaltTex=makeTexture('asphalt','#414344');
  const concreteTex=makeTexture('concrete','#777873');
  const sidewalkTex=makeTexture('sidewalk','#777975');

  const buildingTextures=[
    makeTexture('building','#62615c'),
    makeTexture('building','#555d60'),
    makeTexture('building','#706c64'),
    makeTexture('building','#4b5558')
  ];

  function material(color,roughness=.85,metalness=0,map=null) {
    const key=[color,roughness,metalness,map ? 'texture' : 'plain'].join('-');

    if(!materials[key]) {
      materials[key]=new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness,
        map
      });
    }

    return materials[key];
  }

  function addBox(x,y,z,w,h,d,mat,solid=false) {
    const mesh=new THREE.Mesh(
      new THREE.BoxGeometry(w,h,d),
      mat
    );

    mesh.position.set(x,y,z);
    mesh.castShadow=true;
    mesh.receiveShadow=true;
    scene.add(mesh);

    if(solid) {
      colliders.push({
        minX:x-w/2,
        maxX:x+w/2,
        minZ:z-d/2,
        maxZ:z+d/2
      });
    }

    return mesh;
  }

  // Main ground
  const ground=new THREE.Mesh(
    new THREE.PlaneGeometry(180,180),
    material(0xffffff,1,0,asphaltTex)
  );

  ground.rotation.x=-Math.PI/2;
  ground.position.y=-.08;
  ground.receiveShadow=true;
  scene.add(ground);

  // Main asphalt road
  const road=new THREE.Mesh(
    new THREE.PlaneGeometry(18,160),
    material(0xffffff,.95,0,asphaltTex)
  );

  road.rotation.x=-Math.PI/2;
  road.position.y=-.025;
  road.receiveShadow=true;
  scene.add(road);

  // Road edges
  for(const side of [-1,1]) {
    addBox(side*9.05,.01,0,.12,.03,160,
      material(0xaaa99c),false);
  }

  // Road center markings
  for(let z=-76;z<80;z+=11) {
    addBox(0,.005,z,.12,.015,5,
      material(0xd2c9a8),false);
  }

  // Crosswalks
  for(let stripe=0;stripe<7;stripe++) {
    addBox(
      -7+stripe*2.1,.005,0,
      1.1,.02,4,
      material(0xc9c6b9),false
    );
  }

  // Sidewalks
  for(const side of [-1,1]) {
    const pavement=new THREE.Mesh(
      new THREE.PlaneGeometry(5,160),
      material(0xffffff,.95,0,sidewalkTex)
    );

    pavement.rotation.x=-Math.PI/2;
    pavement.position.set(side*11.5,0,0);
    pavement.receiveShadow=true;
    scene.add(pavement);

    addBox(side*14,.2,0,.25,.4,160,
      material(0x555858),false);
  }

  // Manholes
  const manholeMat=material(0x292d2d,.8,.7);

  for(const z of [-55,-15,30,65]) {
    const cover=new THREE.Mesh(
      new THREE.CylinderGeometry(.65,.65,.045,32),
      manholeMat
    );

    cover.position.set(5,.01,z);
    cover.castShadow=true;
    scene.add(cover);

    for(let i=0;i<8;i++) {
      const angle=i*Math.PI/4;
      const line=addBox(
        5+Math.cos(angle)*.35,.04,
        z+Math.sin(angle)*.35,
        .35,.01,.025,
        material(0x777a76),false
      );
      line.rotation.y=-angle;
    }
  }

  // Buildings
  const buildingColors=[0x77736c,0x687174,0x5b6161,0x777975];

  for(const side of [-1,1]) {
    for(let i=0;i<9;i++) {
      const z=-72+i*18;
      const x=side*(20+Math.random()*3);
      const w=10+Math.random()*5;
      const d=13+Math.random()*4;
      const h=15+Math.random()*23;

      const tex=buildingTextures[i%buildingTextures.length];

      const building=addBox(
        x,h/2,z,w,h,d,
        material(0xffffff,.88,.05,tex),
        true
      );

      // Rooftop
      addBox(
        x,h+.15,z,w+.2,.3,d+.2,
        material(0x353b3c),false
      );

      // Roof machinery
      addBox(
        x,h+.8,z,w*.35,1.2,d*.3,
        material(0x41484a),false
      );

      // Ground floor storefront
      const front=x-side*(w/2+.04);

      addBox(
        front,1.6,z,
        .08,3.1,d*.72,
        material(0x26383c,.25,.45),
        false
      );

      // Storefront columns
      for(const offset of [-d*.38,0,d*.38]) {
        addBox(
          front-.08,1.6,z+offset,
          .2,3.3,.15,
          material(0x303536),false
        );
      }

      // Entrance doors
      addBox(
        front-.12,1.1,z+d*.15,
        .08,2.2,.9,
        material(0x1c2c32,.2,.5),
        false
      );

      // Roof edge details
      for(let j=-1;j<=1;j++) {
        addBox(
          x+side*j*w*.3,h+.4,z-d*.3,
          .1,.8,.1,
          material(0x343a3a),false
        );
      }
    }
  }

  // Cars
  function createCar(x,z,color,rotation=0) {
    const group=new THREE.Group();

    const carMat=material(color,.32,.55);
    const glassMat=material(0x263a44,.18,.7);
    const tireMat=material(0x17191a,.95);
    const chrome=material(0x9b9d97,.3,.85);

    const body=new THREE.Mesh(
      new THREE.BoxGeometry(2.3,.7,4.5),
      carMat
    );
    body.position.y=.8;
    body.castShadow=true;
    group.add(body);

    const hood=new THREE.Mesh(
      new THREE.BoxGeometry(2.25,.25,1.1),
      carMat
    );
    hood.position.set(0,1.18,-1.55);
    group.add(hood);

    const cabin=new THREE.Mesh(
      new THREE.BoxGeometry(1.85,.85,2.15),
      glassMat
    );
    cabin.position.set(0,1.45,.15);
    cabin.castShadow=true;
    group.add(cabin);

    // Roof
    const roof=new THREE.Mesh(
      new THREE.BoxGeometry(1.9,.1,2),
      carMat
    );
    roof.position.set(0,1.9,.15);
    group.add(roof);

    // Wheels
    for(const wx of [-1,1]) {
      for(const wz of [-1.4,1.4]) {
        const wheel=new THREE.Mesh(
          new THREE.CylinderGeometry(.42,.42,.25,24),
          tireMat
        );
        wheel.rotation.z=Math.PI/2;
        wheel.position.set(wx,.43,wz);
        wheel.castShadow=true;
        group.add(wheel);

        const hub=new THREE.Mesh(
          new THREE.CylinderGeometry(.19,.19,.26,16),
          chrome
        );
        hub.rotation.z=Math.PI/2;
        hub.position.copy(wheel.position);
        group.add(hub);
      }
    }

    // Headlights
    for(const sx of [-.75,.75]) {
      const lamp=new THREE.Mesh(
        new THREE.BoxGeometry(.42,.2,.04),
        new THREE.MeshStandardMaterial({
          color:0xffe5b0,
          emissive:0x554020,
          emissiveIntensity:.6
        })
      );

      lamp.position.set(sx,.95,-2.27);
      group.add(lamp);
    }

    // Tail lights
    for(const sx of [-.8,.8]) {
      const lamp=new THREE.Mesh(
        new THREE.BoxGeometry(.35,.2,.04),
        new THREE.MeshStandardMaterial({
          color:0xb82020,
          emissive:0x771111,
          emissiveIntensity:.7
        })
      );
      lamp.position.set(sx,.95,2.27);
      group.add(lamp);
    }

    group.position.set(x,0,z);
    group.rotation.y=rotation;
    scene.add(group);

    colliders.push({
      minX:x-1.4,maxX:x+1.4,
      minZ:z-2.5,maxZ:z+2.5
    });
  }

  createCar(-7,-24,0x414a50);
  createCar(7,18,0x77766d);
  createCar(-7,47,0x343b3e);
  createCar(7,-56,0x6c7775);
  createCar(-7,-69,0x54504b);

  // Streetlights
  for(const side of [-1,1]) {
    for(let z=-70;z<80;z+=24) {
      addBox(side*13.5,3.5,z,.13,7,.13,
        material(0x272c2e,.5,.8),false);

      addBox(side*13.5,7,z+1,.13,.13,2,
        material(0x272c2e),false);

      const lamp=new THREE.PointLight(0xffd9a1,2.2,13);
      lamp.position.set(side*13.5,6.8,z+1);
      scene.add(lamp);

      const bulb=new THREE.Mesh(
        new THREE.SphereGeometry(.13,12,12),
        new THREE.MeshBasicMaterial({color:0xffe1ad})
      );
      bulb.position.copy(lamp.position);
      scene.add(bulb);
    }
  }

  // Street props
  for(let i=0;i<12;i++) {
    const side=i%2===0?-1:1;
    const x=side*(12+Math.random()*1.5);
    const z=-65+i*11;

    // Metal trash bins
    const bin=new THREE.Mesh(
      new THREE.CylinderGeometry(.38,.34,1.15,12),
      material(0x414a4a,.6,.6)
    );
    bin.position.set(x,.58,z);
    bin.castShadow=true;
    scene.add(bin);

    // Lid
    addBox(x,1.2,z,.75,.1,.75,
      material(0x242b2c),false);
  }

  // Atmospheric distant buildings
  for(let i=0;i<28;i++) {
    const x=(Math.random()-.5)*160;
    const z=-95-Math.random()*45;
    const h=20+Math.random()*45;

    addBox(
      x,h/2,z,
      8+Math.random()*8,h,8+Math.random()*8,
      material(0x555e61),false
    );
  }

  // Sky and atmosphere
  scene.background=new THREE.Color(0x89999f);
  scene.fog=new THREE.FogExp2(0x89999f,.0045);

  return {
    colliders,
    spawnPoints:[
      [-5,-38],[5,-48],[-5,-60],[5,-68],
      [-8,35],[8,48],[-5,60],[5,68]
    ]
  };
}
