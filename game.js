
import * as THREE from
'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

import { EffectComposer } from
'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/EffectComposer.js';

import { RenderPass } from
'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/RenderPass.js';

import { SSAOPass } from
'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/SSAOPass.js';

import { UnrealBloomPass } from
'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/UnrealBloomPass.js';

import { OutputPass } from
'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/OutputPass.js';

import {createWorld} from './world.js';
import {Player} from './player.js';
import {Enemies} from './enemies.js';
import {Weapon} from './weapons.js';

const $=id=>document.getElementById(id);

const loading=$('loading');
const menu=$('menu');
const hud=$('hud');
const pauseScreen=$('pauseScreen');
const gameOver=$('gameOver');

// Scene
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x89999f);
scene.fog=new THREE.FogExp2(0x89999f,.0045);

// Camera
const camera=new THREE.PerspectiveCamera(
  75,
  innerWidth/innerHeight,
  .1,
  250
);

// Renderer
const renderer=new THREE.WebGLRenderer({
  antialias:true,
  powerPreference:'high-performance',
  logarithmicDepthBuffer:false
});

renderer.setSize(innerWidth,innerHeight);

renderer.setPixelRatio(
  Math.min(window.devicePixelRatio,1.5)
);

renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;

renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.15;

renderer.setClearColor(0x89999f);

document.body.appendChild(renderer.domElement);

// Post-processing
const composer=new EffectComposer(renderer);

composer.addPass(new RenderPass(scene,camera));

const ssaoPass=new SSAOPass(
  scene,
  camera,
  innerWidth,
  innerHeight
);

ssaoPass.kernelRadius=12;
ssaoPass.minDistance=.002;
ssaoPass.maxDistance=.15;

composer.addPass(ssaoPass);

const bloomPass=new UnrealBloomPass(
  new THREE.Vector2(innerWidth,innerHeight),
  .16,
  .35,
  .88
);

composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// Lighting
const ambient=new THREE.HemisphereLight(
  0xc9d9e2,
  0x343b3b,
  1.7
);

scene.add(ambient);

const sunlight=new THREE.DirectionalLight(
  0xffe5c7,
  3
);

sunlight.position.set(-30,45,25);
sunlight.castShadow=true;

sunlight.shadow.mapSize.width=2048;
sunlight.shadow.mapSize.height=2048;

sunlight.shadow.camera.left=-65;
sunlight.shadow.camera.right=65;
sunlight.shadow.camera.top=65;
sunlight.shadow.camera.bottom=-65;

sunlight.shadow.camera.near=.5;
sunlight.shadow.camera.far=140;
sunlight.shadow.bias=-.00015;
sunlight.shadow.normalBias=.03;

scene.add(sunlight);

// Environment
const world=createWorld(THREE,scene);

// Player
const player=new Player(
  THREE,
  camera,
  world.colliders
);

// AI
const enemies=new Enemies(
  THREE,
  scene,
  world.spawnPoints
);

// Weapon
const weapon=new Weapon(
  THREE,
  scene,
  camera
);

// Game state
let score=0;
let running=false;
let ended=false;
let paused=false;

const clock=new THREE.Clock();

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

  clearTimeout(showToast.timer);

  showToast.timer=setTimeout(()=>{
    toast.style.display='none';
  },900);
}

function showHitmarker(headshot) {
  const marker=$('hitmarker');
  const head=$('headshot');

  marker.style.display='block';

  if(headshot) {
    head.style.display='block';

    clearTimeout(showHitmarker.timer);

    showHitmarker.timer=setTimeout(()=>{
      head.style.display='none';
    },800);
  }

  setTimeout(()=>{
    marker.style.display='none';
  },130);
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

      if(enemies.getRemaining()===0) {
        updateHUD();
        finish(true);
        return;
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

// Input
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

// Pause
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

// Enemy target display
const targetRay=new THREE.Raycaster();

function updateTargetHUD() {
  if(!player.locked) {
    $('targetPanel').style.display='none';
    return;
  }

  targetRay.setFromCamera(
    new THREE.Vector2(0,0),
    camera
  );

  const targets=[];

  for(const enemy of enemies.list) {
    if(enemy.alive) {
      targets.push(...enemy.group.children);
    }
  }

  const hits=targetRay.intersectObjects(targets,false);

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

// Main loop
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

  composer.render();
}

// Resize
window.addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(innerWidth,innerHeight);
  composer.setSize(innerWidth,innerHeight);

  ssaoPass.setSize(innerWidth,innerHeight);

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio,1.5)
  );
});

updateHUD();
animate();

loading.style.display='none';
