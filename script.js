
import * as THREE from 'three';

const loading = document.getElementById('loading');
const game = document.getElementById('game');

let scene, camera, renderer;
let running = false;
let health = 100;
let ammo = 30;
let score = 0;
let enemies = [];
let projectiles = [];
let keys = {};
let lastShot = 0;
let yaw = 0;
let pitch = 0;
let locked = false;

const clock = new THREE.Clock();
const raycaster = new THREE.Raycaster();

function createCity() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x7893a8);
  scene.fog = new THREE.Fog(0x7893a8, 35, 180);

  camera = new THREE.PerspectiveCamera(
    75,
    innerWidth / innerHeight,
    0.1,
    250
  );

  camera.position.set(0, 2, 12);

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance'
  });

  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  game.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xb9d9ff, 0x303b45, 2));

  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.position.set(30, 60, 20);
  sun.castShadow = true;
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(220, 220),
    new THREE.MeshStandardMaterial({
      color: 0x353d46,
      roughness: 0.95
    })
  );

  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // 도로
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 220),
    new THREE.MeshStandardMaterial({ color: 0x171d24 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.015;
  scene.add(road);

  // 도로 중앙선
  for (let z = -100; z < 100; z += 12) {
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.025, 5),
      new THREE.MeshBasicMaterial({ color: 0xe5e5a0 })
    );
    line.position.set(0, 0.04, z);
    scene.add(line);
  }

  // 도시 건물
  const materials = [
    0x465461, 0x53616e, 0x303c4a,
    0x64717c, 0x283d4c
  ].map(color => new THREE.MeshStandardMaterial({
    color,
    roughness: 0.8
  }));

  for (let x = -45; x <= 45; x += 15) {
    for (let z = -75; z <= 75; z += 22) {
      if (Math.abs(x) < 13) continue;

      const height = 12 + Math.random() * 30;
      const width = 8 + Math.random() * 4;

      const building = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, 12),
        materials[Math.floor(Math.random() * materials.length)]
      );

      building.position.set(
        x + (Math.random() - 0.5) * 3,
        height / 2,
        z
      );

      building.castShadow = true;
      building.receiveShadow = true;
      scene.add(building);

      // 건물 창문
      for (let wy = 2; wy < height - 1; wy += 3) {
        const windowMesh = new THREE.Mesh(
          new THREE.BoxGeometry(width * 0.55, 0.7, 0.08),
          new THREE.MeshBasicMaterial({
            color: Math.random() > 0.5 ? 0x6abbd1 : 0x283b49
          })
        );

        windowMesh.position.set(
          building.position.x,
          wy,
          z + 6.05
        );

        scene.add(windowMesh);
      }
    }
  }

  // 가로등
  for (let z = -70; z <= 70; z += 20) {
    for (const x of [-10, 10]) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.12, 6),
        new THREE.MeshStandardMaterial({ color: 0x252d35 })
      );
      pole.position.set(x, 3, z);
      scene.add(pole);

      const lamp = new THREE.PointLight(0x73dfff, 3, 12);
      lamp.position.set(x, 6, z);
      scene.add(lamp);
    }
  }

  createEnemies();
}

function createEnemies() {
  enemies.forEach(enemy => scene.remove(enemy.mesh));
  enemies = [];

  for (let i = 0; i < 8; i++) {
    const group = new THREE.Group();

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 1.4, 0.5),
      new THREE.MeshStandardMaterial({
        color: 0xff684c,
        roughness: 0.6
      })
    );

    body.position.y = 1;
    body.castShadow = true;
    group.add(body);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xe8c4a4 })
    );

    head.position.y = 2;
    group.add(head);

    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xff3333 })
    );

    marker.position.set(0, 2.5, 0);
    group.add(marker);

    group.position.set(
      (Math.random() - 0.5) * 35,
      0,
      -15 - Math.random() * 60
    );

    scene.add(group);

    enemies.push({
      mesh: group,
      hp: 3,
      active: true,
      phase: Math.random() * 6
    });
  }
}

function updateHUD() {
  document.getElementById('health').textContent = health;
  document.getElementById('ammo').textContent = ammo;
  document.getElementById('score').textContent =
    String(score).padStart(4, '0');

  document.getElementById('health-bar').style.width =
    health + '%';

  document.getElementById('ammo-bar').style.width =
    (ammo / 30 * 100) + '%';
}

function fire() {
  if (!running || !locked || ammo <= 0) return;

  const now = performance.now();
  if (now - lastShot < 250) return;
  lastShot = now;

  ammo--;
  updateHUD();

  raycaster.setFromCamera(
    new THREE.Vector2(0, 0),
    camera
  );

  const targets = [];

  enemies.forEach(enemy => {
    if (enemy.active) {
      enemy.mesh.traverse(obj => {
        if (obj.isMesh) {
          obj.userData.enemy = enemy;
          targets.push(obj);
        }
      });
    }
  });

  const hits = raycaster.intersectObjects(targets, false);

  if (hits.length > 0 && hits[0].distance < 60) {
    const enemy = hits[0].object.userData.enemy;

    if (enemy && enemy.active) {
      enemy.hp--;

      if (enemy.hp <= 0) {
        enemy.active = false;
        scene.remove(enemy.mesh);
        score += 100;
        updateHUD();

        if (enemies.every(e => !e.active)) {
          finishMission();
        }
      }
    }
  }

  // 발사 효과
  const flash = new THREE.PointLight(0x00ddff, 5, 5);
  flash.position.copy(camera.position);
  flash.position.add(
    camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(1.5)
  );
  scene.add(flash);
  projectiles.push({ light: flash, time: 0.06 });
}

function finishMission() {
  running = false;
  document.exitPointerLock?.();
  document.getElementById('final-score').textContent =
    'FINAL SCORE: ' + score;
  document.getElementById('result').classList.remove('hidden');
}

function updateEnemies(delta, time) {
  enemies.forEach(enemy => {
    if (!enemy.active) return;

    const target = enemy.mesh.position;
    const distance = target.distanceTo(camera.position);

    enemy.mesh.position.x +=
      Math.sin(time + enemy.phase) * delta * 1.5;

    enemy.mesh.lookAt(camera.position.x, 0, camera.position.z);

    if (distance < 3) {
      health = Math.max(0, health - delta * 5);
      updateHUD();

      if (health <= 0) {
        finishMission();
      }
    }
  });
}

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;

  if (running && locked) {
    const speed = 9 * delta;
    const direction = new THREE.Vector3();

    camera.getWorldDirection(direction);
    direction.y = 0;
    direction.normalize();

    const right = new THREE.Vector3()
      .crossVectors(direction, camera.up)
      .normalize();

    if (keys.KeyW) camera.position.addScaledVector(direction, speed);
    if (keys.KeyS) camera.position.addScaledVector(direction, -speed);
    if (keys.KeyA) camera.position.addScaledVector(right, speed);
    if (keys.KeyD) camera.position.addScaledVector(right, -speed);

    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -90, 90);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -95, 95);
    camera.position.y = 2;

    updateEnemies(delta, time);
  }

  projectiles.forEach(p => {
    p.time -= delta;
    if (p.time <= 0) scene.remove(p.light);
  });

  projectiles = projectiles.filter(p => p.time > 0);

  renderer.render(scene, camera);
}

function resetGame() {
  health = 100;
  ammo = 30;
  score = 0;
  yaw = 0;
  pitch = 0;

  camera.position.set(0, 2, 12);
  camera.rotation.set(0, 0, 0);

  createEnemies();
  updateHUD();

  document.getElementById('result').classList.add('hidden');
  document.getElementById('message').classList.remove('hidden');
}

document.getElementById('start').addEventListener('click', () => {
  document.getElementById('message').classList.add('hidden');
  renderer.domElement.requestPointerLock();
});

document.getElementById('restart').addEventListener('click', resetGame);

document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === renderer.domElement;

  if (locked) {
    running = true;
  } else if (running) {
    running = false;
    document.getElementById('message').classList.remove('hidden');
  }
});

document.addEventListener('mousemove', event => {
  if (!locked || !running) return;

  yaw -= event.movementX * 0.002;
  pitch -= event.movementY * 0.002;

  pitch = THREE.MathUtils.clamp(
    pitch, -Math.PI / 2.2, Math.PI / 2.2
  );

  camera.rotation.order = 'YXZ';
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;
});

document.addEventListener('keydown', event => {
  keys[event.code] = true;

  if (event.code === 'KeyR' && ammo < 30) {
    ammo = 30;
    updateHUD();
  }

  if (event.code === 'Escape') {
    running = false;
  }
});

document.addEventListener('keyup', event => {
  keys[event.code] = false;
});

document.addEventListener('mousedown', event => {
  if (event.button === 0) fire();
});

window.addEventListener('resize', () => {
  if (!camera || !renderer) return;

  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

async function initialize() {
  try {
    createCity();
    updateHUD();
    animate();

    loading.style.display = 'none';
    game.style.display = 'block';

  } catch (error) {
    console.error('GAME INITIALIZATION ERROR:', error);

    document.getElementById('loading-text').textContent =
      'ERROR: ' + error.message;

    document.getElementById('loading-text').style.color = '#ff5555';
  }
}

initialize();
