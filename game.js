
import * as THREE from
'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

import {createWorld} from './world.js';
import {Player} from './player.js';
import {Enemies} from './enemies.js';
import {Weapon} from './weapons.js';

const loading=document.getElementById('loading');
const menu=document.getElementById('menu');
const hud=document.getElementById('hud');
const pauseScreen=document.getElementById('pauseScreen');
const gameOver=document.getElementById('gameOver');

const scene=new THREE.Scene();
scene.background=new THREE.Color(0x899397);

const camera=new THREE.PerspectiveCamera(
  75,innerWidth/innerHeight,.1,250
);

const renderer=new THREE.WebGLRenderer({
  antialias:true,
  powerPreference:'high-performance'
});

renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.15;

document.body.appendChild(renderer.domElement);

// Lighting
scene.add(new THREE.HemisphereLight(
  0xdce8ef,0x343b3b,2
));

const sunlight=new THREE.DirectionalLight(
  0xffe5c3,2.5
);

sunlight.position.set(-25,40,20);
sunlight.castShadow=true;
sunlight.shadow.mapSize.set(2048,2048);
sunlight.shadow.camera.left=-55;
sunlight.shadow.camera.right=55;
sunlight.shadow.camera.top=55;
sunlight.shadow.camera.bottom=-55;
scene.add(sunlight);

// World
const world=createWorld(THREE,scene);

// Player and AI
const player=new Player(
  THREE,camera,world.colliders
);

const enemies=new Enemies(
  THREE,scene,world.spawnPoints
);

// Weapon
const weapon=new Weapon(
  THREE,scene,camera
);

let score=0;
let running=false;
let ended=false;
let paused=false;

const clock=new THREE.Clock();

const $=id=>document.getElementById(id);

function updateHUD() {
  $('health').textContent=player.health;
  $('healthFill').style.width=
    (player.health/150*100)+'%';

  $('ammo').textContent=weapon.ammo;
  $('reserve').textContent=weapon.reserve;

  $('score').textContent=
    String(score).padStart(6,'0');

  $('remaining').textContent=
    String(enemies.getRemaining()).padStart(2,'0');
}

function showToast(text) {
  const toast=$('toast');
  toast.textContent=text;
  toast.style.display='block';

  setTimeout(()=>{
    toast.style.display='none';
  },900);
}

function showHitmarker(headshot) {
  const marker=$('hitmarker');
  const head=$('headshot');

  marker.style.display='block';

  if(headshot) {
    head.style.display='block';
    setTimeout(()=>head.style.display='none',800);
  }

  setTimeout(()=>marker.style.display='none',130);
}

function shoot() {
  if(!running || paused || ended || !player.locked) return;

  const result=weapon.shoot(enemies);

  if(result) {
    showHitmarker(result.headshot);

    if(result.headshot) {
      showToast('HEADSHOT!');
    } else {
      showToast('HIT!');
    }

    if(result.killed) {
      score+=result.headshot?150:100;
      updateHUD();

      if(enemies.getRemaining()===0) {
        finish(true);
      }
    }
  }

  updateHUD();
}

function reload() {
  if(!running || paused || ended) return;

  const started=weapon.reload();

  if(!started) return;

  $('reloadMessage').style.display='block';
  showToast('RELOADING');

  started.then(()=>{
    $('reloadMessage').style.display='none';
    updateHUD();
  });
}

function damagePlayer(amount) {
  if(ended) return;

  player.takeDamage(amount);
  updateHUD();

  if(player.health<=0) {
    finish(false);
  }
}

function finish(victory) {
  if(ended) return;

  ended=true;
  running=false;
  document.exitPointerLock();

  hud.style.display='none';
  pauseScreen.style.display='none';
  gameOver.style.display='flex';

  $('resultTitle').textContent=
    victory?'MISSION COMPLETE':'MISSION FAILED';

  $('finalScore').textContent=
    'FINAL SCORE: '+score;
}

function startGame() {
  menu.style.display='none';
  pauseScreen.style.display='none';
  gameOver.style.display='none';
  hud.style.display='block';

  running=true;
  paused=false;
  ended=false;

  document.body.requestPointerLock();
  updateHUD();
}

function resumeGame() {
  if(!running || ended) return;

  paused=false;
  pauseScreen.style.display='none';
  document.body.requestPointerLock();
}

document.addEventListener('mousedown',e=>{
  if(e.button===0) shoot();
});

document.addEventListener('keydown',e=>{
  if(e.code==='KeyR') reload();
});

$('startButton').addEventListener('click',startGame);
$('restartButton').addEventListener('click',()=>{
  location.reload();
});
$('resumeButton').addEventListener('click',resumeGame);

document.addEventListener('pointerlockchange',()=>{
  if(!running || ended) return;

  if(!player.locked) {
    paused=true;
    pauseScreen.style.display='flex';
  } else {
    paused=false;
    pauseScreen.style.display='none';
  }
});

// Enemy HUD
function updateTargetHUD() {
  if(!player.locked) {
    $('targetPanel').style.display='none';
    return;
  }

  const ray=new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2(0,0),camera);

  const targets=[];

  for(const enemy of enemies.list) {
    if(enemy.alive) targets.push(...enemy.group.children);
  }

  const hits=ray.intersectObjects(targets,false);

  if(!hits.length) {
    $('targetPanel').style.display='none';
    return;
  }

  const found=enemies.getEnemyFromObject(hits[0].object);

  if(!found) {
    $('targetPanel').style.display='none';
    return;
  }

  $('targetPanel').style.display='block';
  $('targetHP').textContent=
    `${found.enemy.hp} / 150`;

  $('targetBarFill').style.width=
    (found.enemy.hp/150*100)+'%';
}

// Game loop
function animate() {
  requestAnimationFrame(animate);

  const dt=Math.min(clock.getDelta(),.05);

  if(running && !paused && !ended) {
    player.update(dt);

    weapon.update(dt,player.aiming);

    enemies.update(
      dt,
      player,
      damagePlayer
    );

    updateTargetHUD();
    updateHUD();
  }

  renderer.render(scene,camera);
}

// Resize
window.addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
});

updateHUD();
animate();

loading.style.display='none';
