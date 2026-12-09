
import * as THREE from
'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x89949a);
scene.fog = new THREE.Fog(0x89949a, 25, 100);

const camera = new THREE.PerspectiveCamera(
  75, innerWidth / innerHeight, 0.1, 200
);

camera.position.set(0, 1.7, 8);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x39404a, 2));

const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.position.set(-15, 25, 10);
sun.castShadow = true;
scene.add(sun);

function box(x,y,z,sx,sy,sz,color) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(sx,sy,sz),
    new THREE.MeshStandardMaterial({color, roughness:0.9})
  );
  mesh.position.set(x,y,z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

// Ground
box(0,-0.5,0,120,1,120,0x555b56);

// Buildings
for(let i=0;i<16;i++){
  const x = (Math.random()-.5)*75;
  const z = (Math.random()-.5)*75;

  if(Math.abs(x)<10 && Math.abs(z)<10) continue;

  const h = 4+Math.random()*10;
  box(x,h/2,z,5+Math.random()*5,h,5+Math.random()*5,
    [0x666b6c,0x77746c,0x50585c][i%3]);
}

// Roads and cover
box(0,0.02,0,9,0.05,110,0x303437);

for(let i=0;i<12;i++){
  box(
    (Math.random()-.5)*50,
    0.7,
    (Math.random()-.5)*50,
    3,1.4,2,0x555d56
  );
}

// Fictional energy blaster
const weapon = new THREE.Group();
const gun = new THREE.Mesh(
  new THREE.BoxGeometry(.18,.2,.65),
  new THREE.MeshStandardMaterial({
    color:0x333b42, metalness:.8, roughness:.3
  })
);
gun.position.set(.35,-.28,-.65);
weapon.add(gun);

const barrel = new THREE.Mesh(
  new THREE.BoxGeometry(.09,.09,.4),
  new THREE.MeshStandardMaterial({
    color:0x66d9ff, emissive:0x117799
  })
);
barrel.position.set(.35,-.23,-1.05);
weapon.add(barrel);
camera.add(weapon);
scene.add(camera);

// Controls
const keys = {};
let locked = false;
let health = 100;
let score = 0;
let ammo = 30;
let reserve = 120;
let reloading = false;
let gameEnded = false;
let velocityY = 0;
let grounded = true;

document.addEventListener('keydown',e=>{
  keys[e.code] = true;

  if(e.code==='KeyR') reload();
  if(e.code==='Space' && grounded) {
    velocityY = 6;
    grounded = false;
  }
});

document.addEventListener('keyup',e=>{
  keys[e.code] = false;
});

document.addEventListener('mousemove',e=>{
  if(!locked) return;

  camera.rotation.order = 'YXZ';
  camera.rotation.y -= e.movementX * .002;
  camera.rotation.x -= e.movementY * .002;
  camera.rotation.x = THREE.MathUtils.clamp(
    camera.rotation.x,-1.5,1.5
  );
});

document.addEventListener('click',()=>{
  if(locked) shoot();
});

document.addEventListener('pointerlockchange',()=>{
  locked = document.pointerLockElement===renderer.domElement;
});

document.getElementById('play').onclick=()=>{
  document.getElementById('start').style.display='none';
  document.getElementById('hud').style.display='block';
  renderer.domElement.requestPointerLock();
};

// Enemies
const enemies = [];

function createEnemy(x,z){
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(.8,1.2,.45),
    new THREE.MeshStandardMaterial({color:0x8b4034})
  );
  body.position.y=.9;
  body.castShadow=true;
  group.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(.28,12,12),
    new THREE.MeshStandardMaterial({color:0xb98a70})
  );
  head.position.y=1.7;
  group.add(head);

  group.position.set(x,0,z);
  scene.add(group);

  enemies.push({group,hp:100,attack:0});
}

for(let i=0;i<5;i++){
  createEnemy(
    (Math.random()-.5)*35,
    -15-Math.random()*25
  );
}

const raycaster = new THREE.Raycaster();

function shoot(){
  if(gameEnded || reloading || ammo<=0) return;

  ammo--;

  raycaster.setFromCamera(new THREE.Vector2(0,0),camera);

  const targets = enemies.map(e=>e.group);
  const hits = raycaster.intersectObjects(targets,true);

  if(hits.length){
    const target = hits[0].object.parent;
    const enemy = enemies.find(e=>
      e.group===target || e.group.children.includes(hits[0].object)
    );

    if(enemy){
      enemy.hp-=50;

      if(enemy.hp<=0){
        scene.remove(enemy.group);
        enemies.splice(enemies.indexOf(enemy),1);
        score+=100;
        createEnemy(
          (Math.random()-.5)*40,
          -20-Math.random()*25
        );
      }
    }
  }

  updateHUD();
}

function reload(){
  if(reloading || ammo===30 || reserve<=0 || gameEnded) return;

  reloading=true;
  document.getElementById('message').textContent='RELOADING...';

  setTimeout(()=>{
    const amount=Math.min(30-ammo,reserve);
    ammo+=amount;
    reserve-=amount;
    reloading=false;
    document.getElementById('message').textContent='';
    updateHUD();
  },1300);
}

function updateHUD(){
  document.getElementById('health').textContent='HP '+health;
  document.getElementById('ammo').textContent=ammo+' / '+reserve;
  document.getElementById('score').textContent='SCORE '+score;
}

function endGame(){
  if(gameEnded) return;
  gameEnded=true;
  document.exitPointerLock();
  document.getElementById('hud').style.display='none';
  document.getElementById('gameover').style.display='flex';
  document.getElementById('finalscore').textContent='FINAL SCORE: '+score;
}

// Main game loop
const clock = new THREE.Clock();

function animate(){
  requestAnimationFrame(animate);

  const dt=Math.min(clock.getDelta(),.05);

  if(locked && !gameEnded){
    const speed=keys.ShiftLeft?9:5;

    const forward=new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y=0;
    forward.normalize();

    const right=new THREE.Vector3()
      .crossVectors(forward,new THREE.Vector3(0,1,0))
      .normalize();

    if(keys.KeyW) camera.position.addScaledVector(forward,speed*dt);
    if(keys.KeyS) camera.position.addScaledVector(forward,-speed*dt);
    if(keys.KeyD) camera.position.addScaledVector(right,-speed*dt);
    if(keys.KeyA) camera.position.addScaledVector(right,speed*dt);

    camera.position.x=THREE.MathUtils.clamp(camera.position.x,-55,55);
    camera.position.z=THREE.MathUtils.clamp(camera.position.z,-55,55);

    velocityY-=18*dt;
    camera.position.y+=velocityY*dt;

    if(camera.position.y<=1.7){
      camera.position.y=1.7;
      velocityY=0;
      grounded=true;
    }

    for(const enemy of enemies){
      const g=enemy.group;
      const direction=new THREE.Vector3()
        .subVectors(camera.position,g.position);
      direction.y=0;

      const distance=direction.length();

      if(distance>1.8){
        direction.normalize();
        g.position.addScaledVector(direction,1.5*dt);
        g.lookAt(camera.position.x,0,camera.position.z);
      }

      enemy.attack-=dt;

      if(distance<2.5 && enemy.attack<=0){
        health-=5;
        enemy.attack=1.2;
        updateHUD();
        if(health<=0) endGame();
      }
    }
  }

  renderer.render(scene,camera);
}

updateHUD();
animate();

window.addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
});
