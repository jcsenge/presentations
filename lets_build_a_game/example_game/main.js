import * as THREE from 'three';
import { createGame, step } from './logic.js';
import { theme } from './theme.js';

const ARENA_RADIUS = 30;
const BULLET_HEIGHT = 0.8;
const MAX_DT = 0.05;
const LOOK_SENSITIVITY = 0.0025;
const MAX_PITCH = 0.9;
const MIN_PITCH = -0.2;
const CAMERA_BACK = 6;
const CAMERA_UP = 3.5;
const RING_COUNT = 5;
const RING_SEGMENTS = 64;
const SPOKE_COUNT = 24;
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

const dpr = window.devicePixelRatio || 1;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: dpr < 2, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(dpr, 1.5));

const scene = new THREE.Scene();
scene.background = new THREE.Color(palette.background);
scene.fog = new THREE.Fog(palette.fog, 25, 90);

const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 200);

scene.add(new THREE.AmbientLight(0xffffff, 0.8));
const sun = new THREE.DirectionalLight(0xffffff, 1.2);
sun.position.set(10, 20, 8);
scene.add(sun);

const buildGridGeometry = () => {
  const ringCount = RING_COUNT;
  const positions = new Float32Array((ringCount * RING_SEGMENTS + SPOKE_COUNT) * 6);
  const colors = new Float32Array(positions.length);
  const ringColor = new THREE.Color(palette.grid1);
  const spokeColor = new THREE.Color(palette.grid2);
  let offset = 0;
  const pushSegment = (x0, z0, x1, z1, color) => {
    positions.set([x0, 0.01, z0, x1, 0.01, z1], offset);
    colors.set([color.r, color.g, color.b, color.r, color.g, color.b], offset);
    offset += 6;
  };
  for (let ring = 1; ring <= ringCount; ring++) {
    const radius = (ring * ARENA_RADIUS) / (ringCount + 1);
    for (let i = 0; i < RING_SEGMENTS; i++) {
      const a0 = (i / RING_SEGMENTS) * Math.PI * 2;
      const a1 = ((i + 1) / RING_SEGMENTS) * Math.PI * 2;
      pushSegment(Math.cos(a0) * radius, Math.sin(a0) * radius, Math.cos(a1) * radius, Math.sin(a1) * radius, ringColor);
    }
  }
  for (let i = 0; i < SPOKE_COUNT; i++) {
    const angle = (i / SPOKE_COUNT) * Math.PI * 2;
    pushSegment(0, 0, Math.cos(angle) * ARENA_RADIUS, Math.sin(angle) * ARENA_RADIUS, spokeColor);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
};

const buildArena = () => {
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(ARENA_RADIUS, 48),
    new THREE.MeshBasicMaterial({ color: palette.background })
  );
  floor.rotation.x = -Math.PI / 2;

  const grid = new THREE.LineSegments(buildGridGeometry(), new THREE.LineBasicMaterial({ vertexColors: true }));
  const edge = new THREE.Mesh(
    new THREE.TorusGeometry(ARENA_RADIUS, 0.2, 6, 64),
    new THREE.MeshBasicMaterial({ color: palette.accent })
  );
  edge.rotation.x = Math.PI / 2;
  edge.position.y = 0.2;

  const arena = new THREE.Group();
  arena.add(floor, grid, edge);
  return arena;
};
scene.add(buildArena());

const keys = new Set();
const view = { yaw: 0, pitch: 0.3 };
let state = createGame(Date.now() >>> 0);
let locked = false;
let playerMesh = null;
let obstacleGroup = null;
const enemyMeshes = new Map();
const bulletMeshes = new Map();
const activePops = [];
const lookTarget = new THREE.Vector3();
const shownHud = { score: null, wave: null, time: null, enemies: null, finalScore: null };
let syncStamp = 0;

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

const buildWorld = () => {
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

const updateCamera = () => {
  const { player } = state;
  const pitchLift = view.pitch * 4;
  const back = CAMERA_BACK * (1 - 0.3 * Math.max(view.pitch, 0));
  camera.position.set(
    player.x + Math.sin(view.yaw) * back,
    CAMERA_UP + pitchLift,
    player.z + Math.cos(view.yaw) * back
  );
  camera.lookAt(player.x, 1, player.z);
};

const setHud = (key, value) => {
  if (shownHud[key] === value) return;
  shownHud[key] = value;
  hud[key].textContent = value;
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
  state = createGame(Date.now() >>> 0);
  buildWorld();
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
  if (document.hidden) return;
  if (locked && state.status === 'playing') {
    const previousStatus = state.status;
    state = step(state, Math.min(realDt, MAX_DT), readInput());
    if (state.status !== previousStatus) showOverlays();
  }
  syncScene();
  updatePops(Math.min(realDt, MAX_POP_DT));
  updateCamera();
  updateHud();
  renderer.render(scene, camera);
};

document.addEventListener('visibilitychange', () => {
  lastTime = performance.now();
  if (document.hidden) keys.clear();
});

window.__game = { getState: () => state };

resize();
buildWorld();
showOverlays();
requestAnimationFrame(frame);
