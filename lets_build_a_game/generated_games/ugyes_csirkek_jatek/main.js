import * as THREE from 'three';
import { createGame, step, WORLD_RADIUS } from './logic.js';
import { buildWorld } from './world.js';
import { theme } from './theme.js';

const BULLET_HEIGHT = 0.8;
const MAX_DT = 0.05;
const LOOK_SENSITIVITY = 0.0025;
const MAX_PITCH = 0.9;
const MIN_PITCH = -0.2;
const CAMERA_BACK = 6;
const CAMERA_UP = 3.5;
const POP_HEIGHT = 0.8;
const MAX_POPS = 12;
const MAX_POP_DT = 0.1;
const { palette } = theme;

const canvas = document.getElementById('canvas');
const playOverlay = document.getElementById('play');
const gameOverOverlay = document.getElementById('gameover');
const hud = Object.fromEntries(
  ['score', 'wave', 'time', 'enemies', 'finalScore'].map((id) => [id, document.getElementById(id)])
);
const minimap = document.getElementById('minimap');
const minimapContext = minimap.getContext('2d');

const dpr = window.devicePixelRatio || 1;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: dpr < 2, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(dpr, 1.5));

const scene = new THREE.Scene();
scene.background = new THREE.Color(palette.background);
scene.fog = new THREE.Fog(palette.fog, 40, 190);

const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 600);

scene.add(new THREE.AmbientLight(0xc8b6ff, 0.85));
const sun = new THREE.DirectionalLight(0xffc58a, 1.25);
sun.position.set(10, 20, 8);
scene.add(sun);

const world = buildWorld(THREE, WORLD_RADIUS);
const worldColliders = world.colliders ?? [];
scene.add(world.group);

const keys = new Set();
const view = { yaw: 0, pitch: 0.3 };
let state = createGame(Date.now() >>> 0, worldColliders);
let locked = false;
let playerMesh = null;
let obstacleGroup = null;
let cameraInitialized = false;
const enemyMeshes = new Map();
const bulletMeshes = new Map();
const activePops = [];
const lookTarget = new THREE.Vector3();
const shownHud = { score: null, wave: null, time: null, enemies: null, finalScore: null };
let syncStamp = 0;
let animationSeconds = 0;
let scorePopTimeout = 0;
const moveContext = { moving: false };
const emptyContext = Object.freeze({});
const mapPosition = { x: 0, y: 0 };

const isDown = (...codes) => codes.some((code) => keys.has(code));

const readInput = () => ({
  moveX: (isDown('KeyD', 'ArrowRight') ? 1 : 0) - (isDown('KeyA', 'ArrowLeft') ? 1 : 0),
  moveZ: (isDown('KeyS', 'ArrowDown') ? 1 : 0) - (isDown('KeyW', 'ArrowUp') ? 1 : 0),
  yaw: view.yaw,
  shoot: isDown('Space'),
});

const clearMeshes = (meshes) => {
  meshes.forEach((mesh) => scene.remove(mesh));
  meshes.clear();
};

const clearPops = () => {
  activePops.forEach((pop) => scene.remove(pop.mesh));
  activePops.length = 0;
};

const buildEntities = () => {
  clearMeshes(enemyMeshes);
  clearMeshes(bulletMeshes);
  clearPops();
  [playerMesh, obstacleGroup].forEach((item) => item && scene.remove(item));
  playerMesh = theme.createPlayer(THREE);
  obstacleGroup = new THREE.Group();
  state.obstacles.forEach((o) => {
    const mesh = theme.createObstacle(THREE);
    mesh.position.set(o.x, 0, o.z);
    obstacleGroup.add(mesh);
  });
  scene.add(playerMesh, obstacleGroup);
};

const spawnPop = (position) => {
  if (typeof theme.createPop !== 'function' || activePops.length >= MAX_POPS) return;
  const mesh = theme.createPop(THREE);
  mesh.position.set(position.x, POP_HEIGHT, position.z);
  scene.add(mesh);
  activePops.push({ mesh, age: 0 });
};

const updatePops = (dt) => {
  for (let i = activePops.length - 1; i >= 0; i--) {
    const pop = activePops[i];
    pop.age += dt;
    if (!pop.mesh.userData.update(pop.age)) {
      scene.remove(pop.mesh);
      activePops.splice(i, 1);
    }
  }
};

const syncEntities = (meshes, entities, create, y, onUpdate, onRemove) => {
  const stamp = ++syncStamp;
  for (const entity of entities) {
    let mesh = meshes.get(entity.id);
    if (!mesh) {
      mesh = create(THREE);
      meshes.set(entity.id, mesh);
      scene.add(mesh);
    }
    mesh.userData.stamp = stamp;
    mesh.position.set(entity.x, y, entity.z);
    onUpdate(mesh);
  }
  meshes.forEach((mesh, id) => {
    if (mesh.userData.stamp === stamp) return;
    scene.remove(mesh);
    meshes.delete(id);
    onRemove(mesh);
  });
};

const noop = () => {};

const animateEntity = (mesh) => mesh.userData.animate?.(animationSeconds, emptyContext);
const setMapPosition = (x, z, centerX, centerY, scale) => {
  mapPosition.x = centerX + x * scale;
  mapPosition.y = centerY + z * scale;
};

const syncScene = () => {
  const { player } = state;
  playerMesh.position.set(player.x, 0, player.z);
  playerMesh.rotation.y = player.yaw;
  lookTarget.set(player.x, 0, player.z);
  syncEntities(enemyMeshes, state.enemies, theme.createEnemy, 0, (mesh) => mesh.lookAt(lookTarget), (mesh) =>
    spawnPop(mesh.position)
  );
  syncEntities(bulletMeshes, state.bullets, theme.createBullet, BULLET_HEIGHT, noop, noop);
};

const updateCamera = (dt) => {
  const { player } = state;
  const targetFov = moveContext.moving ? 74 : 70;
  const nextFov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-8 * dt));
  if (Math.abs(nextFov - camera.fov) > 0.01) {
    camera.fov = nextFov;
    camera.updateProjectionMatrix();
  }
  const pitchLift = view.pitch * 4;
  const back = CAMERA_BACK * (1 - 0.3 * Math.max(view.pitch, 0));
  const targetPosition = new THREE.Vector3(
    player.x + Math.sin(view.yaw) * back,
    CAMERA_UP + pitchLift,
    player.z + Math.cos(view.yaw) * back
  );
  if (!cameraInitialized) {
    camera.position.copy(targetPosition);
    cameraInitialized = true;
  } else {
    camera.position.lerp(targetPosition, 1 - Math.exp(-7 * dt));
  }
  camera.lookAt(player.x, 1, player.z);
};

const drawMinimap = () => {
  const { width, height } = minimap;
  const centerX = width / 2;
  const centerY = height / 2;
  const scale = 75 / WORLD_RADIUS;
  minimapContext.clearRect(0, 0, width, height);
  minimapContext.beginPath();
  minimapContext.arc(centerX, centerY, WORLD_RADIUS * scale, 0, Math.PI * 2);
  minimapContext.strokeStyle = '#ffd23f';
  minimapContext.lineWidth = 2;
  minimapContext.stroke();
  minimapContext.fillStyle = '#8fcf7a';
  minimapContext.globalAlpha = 0.45;
  for (let i = 0; i < worldColliders.length; i++) {
    const collider = worldColliders[i];
    setMapPosition(collider.x, collider.z, centerX, centerY, scale);
    minimapContext.beginPath();
    minimapContext.arc(mapPosition.x, mapPosition.y, 1.2, 0, Math.PI * 2);
    minimapContext.fill();
  }
  minimapContext.globalAlpha = 1;
  minimapContext.fillStyle = '#3f9d3a';
  for (let i = 0; i < state.obstacles.length; i++) {
    const obstacle = state.obstacles[i];
    setMapPosition(obstacle.x, obstacle.z, centerX, centerY, scale);
    minimapContext.beginPath();
    minimapContext.arc(mapPosition.x, mapPosition.y, 2.5, 0, Math.PI * 2);
    minimapContext.fill();
  }
  minimapContext.fillStyle = '#fff6e8';
  minimapContext.strokeStyle = '#5a3a1e';
  minimapContext.lineWidth = 1;
  for (let i = 0; i < state.enemies.length; i++) {
    const enemy = state.enemies[i];
    setMapPosition(enemy.x, enemy.z, centerX, centerY, scale);
    minimapContext.beginPath();
    minimapContext.arc(mapPosition.x, mapPosition.y, 3, 0, Math.PI * 2);
    minimapContext.fill();
    minimapContext.stroke();
  }
  setMapPosition(state.player.x, state.player.z, centerX, centerY, scale);
  const playerX = mapPosition.x;
  const playerY = mapPosition.y;
  const forwardX = -Math.sin(view.yaw);
  const forwardY = -Math.cos(view.yaw);
  const sideX = -forwardY;
  const sideY = forwardX;
  minimapContext.beginPath();
  minimapContext.moveTo(playerX + forwardX * 7, playerY + forwardY * 7);
  minimapContext.lineTo(playerX - forwardX * 4 + sideX * 4, playerY - forwardY * 4 + sideY * 4);
  minimapContext.lineTo(playerX - forwardX * 4 - sideX * 4, playerY - forwardY * 4 - sideY * 4);
  minimapContext.closePath();
  minimapContext.fillStyle = '#e8662a';
  minimapContext.fill();
};

const setHud = (key, value) => {
  if (shownHud[key] === value) return;
  const scoreGain = key === 'score' && shownHud.score !== null ? value - shownHud.score : 0;
  shownHud[key] = value;
  hud[key].textContent = value;
  if (scoreGain > 0) {
    hud.score.dataset.gain = `+${scoreGain}`;
    hud.score.classList.remove('score-pop');
    void hud.score.offsetWidth;
    hud.score.classList.add('score-pop');
    clearTimeout(scorePopTimeout);
    scorePopTimeout = setTimeout(() => hud.score.classList.remove('score-pop'), 600);
  }
};

const updateHud = () => {
  setHud('score', state.score);
  setHud('wave', state.wave);
  setHud('time', Math.floor(state.elapsed));
  setHud('enemies', state.enemies.length);
};

const showOverlays = () => {
  const dead = state.status === 'dead';
  playOverlay.classList.toggle('hidden', locked || dead);
  gameOverOverlay.classList.toggle('hidden', !dead);
  setHud('finalScore', state.score);
};

const restart = () => {
  state = createGame(Date.now() >>> 0, worldColliders);
  buildEntities();
  cameraInitialized = false;
  showOverlays();
};

const resize = () => {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
};

window.addEventListener('resize', resize);
window.addEventListener('keydown', (event) => {
  keys.add(event.code);
  if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
  if (event.code === 'KeyR' && state.status === 'dead') restart();
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => keys.clear());

document.body.addEventListener('click', () => {
  if (!locked) canvas.requestPointerLock();
});

document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === canvas;
  if (!locked) keys.clear();
  showOverlays();
});

document.addEventListener('mousemove', (event) => {
  if (!locked) return;
  view.yaw -= event.movementX * LOOK_SENSITIVITY;
  view.pitch = Math.min(MAX_PITCH, Math.max(MIN_PITCH, view.pitch + event.movementY * LOOK_SENSITIVITY));
});

let lastTime = performance.now();
const frame = (now) => {
  requestAnimationFrame(frame);
  const realDt = (now - lastTime) / 1000;
  lastTime = now;
  world.animate(now / 1000);
  if (document.hidden) return;
  if (locked && state.status === 'playing') {
    const previousStatus = state.status;
    state = step(state, Math.min(realDt, MAX_DT), readInput());
    if (state.status !== previousStatus) showOverlays();
  }
  syncScene();
  const seconds = now / 1000;
  moveContext.moving = locked && state.status === 'playing' && (
    keys.has('KeyW') || keys.has('KeyA') || keys.has('KeyS') || keys.has('KeyD') ||
    keys.has('ArrowUp') || keys.has('ArrowLeft') || keys.has('ArrowDown') || keys.has('ArrowRight')
  );
  animationSeconds = seconds;
  playerMesh.userData.animate?.(seconds, moveContext);
  enemyMeshes.forEach(animateEntity);
  for (let i = 0; i < obstacleGroup.children.length; i++) {
    obstacleGroup.children[i].userData.animate?.(seconds, emptyContext);
  }
  updatePops(Math.min(realDt, MAX_POP_DT));
  updateCamera(realDt);
  drawMinimap();
  updateHud();
  renderer.render(scene, camera);
};

document.addEventListener('visibilitychange', () => {
  lastTime = performance.now();
  if (document.hidden) keys.clear();
});

window.__game = { getState: () => state };

resize();
buildEntities();
showOverlays();
requestAnimationFrame(frame);
