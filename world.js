
export function createWorld(THREE, scene) {
  const colliders = [];
  const materials = {};

  function mat(color, roughness=0.85, metalness=0) {
    const key = `${color}-${roughness}-${metalness}`;
    if (!materials[key]) {
      materials[key] = new THREE.MeshStandardMaterial({
        color, roughness, metalness
      });
    }
    return materials[key];
  }

  function block(x,y,z,w,h,d,color,solid=true) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w,h,d),
      mat(color)
    );
    mesh.position.set(x,y,z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    if (solid) {
      colliders.push({
        minX:x-w/2, maxX:x+w/2,
        minZ:z-d/2, maxZ:z+d/2
      });
    }
    return mesh;
  }

  // Asphalt ground
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(180,180),
    mat(0x414648,1)
  );
  ground.rotation.x=-Math.PI/2;
  ground.position.y=-0.06;
  ground.receiveShadow=true;
  scene.add(ground);

  // Main road
  block(0,-0.015,0,18,.03,160,0x292e30,false);

  // Road markings
  for(let z=-75;z<80;z+=12) {
    block(0,.008,z,0.16,.015,5,0xb5ad8e,false);
  }

  // Sidewalks
  for(const side of [-1,1]) {
    block(side*11,.05,0,4,.1,160,0x777876,false);
    for(let z=-78;z<80;z+=5) {
      block(side*11,.105,z,4,.025,.07,0x505455,false);
    }
  }

  // City buildings
  const buildingColors=[
    0x555b5c,0x686765,0x77736a,
    0x4c565b,0x666d70,0x55524d
  ];

  for(let side of [-1,1]) {
    for(let i=0;i<9;i++) {
      const z=-70+i*18;
      const x=side*(19+Math.random()*5);
      const w=9+Math.random()*5;
      const d=12+Math.random()*5;
      const h=12+Math.random()*23;
      const color=buildingColors[
        Math.floor(Math.random()*buildingColors.length)
      ];

      block(x,h/2,z,w,h,d,color);

      // Building facade and window panels
      const frontX=x-side*(w/2+.025);
      const windowMat=mat(0x34434a,.28,.25);
      const frameMat=mat(0x252b2e);

      for(let floor=1;floor<h-1;floor+=2.7) {
        for(let j=0;j<3;j++) {
          const wz=z-d/2+2+j*(d-4)/2;
          const window=new THREE.Mesh(
            new THREE.BoxGeometry(.08,1.45,1.45),
            windowMat
          );
          window.position.set(frontX,floor,wz);
          scene.add(window);
        }
      }

      // Rooftop equipment
      block(x,h+.5,z,w*.45,1,d*.3,0x363c3d,false);
    }
  }

  // Parked cars
  function createCar(x,z,color,rotation=0) {
    const car=new THREE.Group();

    const body=new THREE.Mesh(
      new THREE.BoxGeometry(2.3,.8,4.5),
      mat(color,.35,.3)
    );
    body.position.y=.8;
    body.castShadow=true;
    car.add(body);

    const cabin=new THREE.Mesh(
      new THREE.BoxGeometry(1.8,.8,2.1),
      mat(0x27343a,.25,.5)
    );
    cabin.position.set(0,1.55,-.2);
    car.add(cabin);

    for(const xw of [-1,1]) {
      for(const zw of [-1.4,1.4]) {
        const wheel=new THREE.Mesh(
          new THREE.CylinderGeometry(.42,.42,.22,16),
          mat(0x17191a)
        );
        wheel.rotation.z=Math.PI/2;
        wheel.position.set(xw, .43, zw);
        car.add(wheel);
      }
    }

    car.position.set(x,0,z);
    car.rotation.y=rotation;
    scene.add(car);

    // Approximate collision bounds
    colliders.push({
      minX:x-1.4,maxX:x+1.4,
      minZ:z-2.5,maxZ:z+2.5
    });
  }

  createCar(-8,-22,0x454e55);
  createCar(8,15,0x77756b);
  createCar(-8,45,0x343d43);
  createCar(8,-55,0x777d7b);

  // Street lights
  for(let side of [-1,1]) {
    for(let z=-70;z<75;z+=24) {
      block(side*12.5,3.5,z,.15,7,.15,0x252a2b,false);
      block(side*12.5,7,z+1,.15,.12,2,0x252a2b,false);

      const lamp=new THREE.PointLight(0xffdba0,3,12);
      lamp.position.set(side*12.5,6.7,z+1);
      scene.add(lamp);
    }
  }

  // Street props: crates, barriers and bins
  for(let i=0;i<12;i++) {
    const side=i%2===0?-1:1;
    const x=side*(12.5+Math.random()*3);
    const z=-65+i*11;

    block(x,.65,z,1.2,1.3,1.2,
      i%2===0?0x575044:0x454e50);
  }

  // Distant skyline
  for(let i=0;i<18;i++) {
    const x=(Math.random()-.5)*150;
    const z=-85-Math.random()*25;
    const h=15+Math.random()*35;

    block(x,h/2,z,8,h,8,0x42494b,false);
  }

  // Atmosphere
  scene.fog=new THREE.FogExp2(0x899397,.006);

  return {
    colliders,
    spawnPoints:[
      [-5,-38],[5,-48],[-5,-60],[5,-68],
      [-8,35],[8,48],[-5,60],[5,68]
    ]
  };
}
