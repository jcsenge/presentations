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
const { palette } = theme;

const canvas = document.getElementById('canvas');
const playOverlay = document.getElementById('play');
const gameOverOverlay = document.getElementById('gameover');
const hud = Object.fromEntries(
  ['score', 'wave', 'time', 'enemies', 'finalScore'].map((id) => [id, document.getElementById(id)])
);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.background = new THREE.Color(palette.background);
scene.fog = new THREE.Fog(palette.fog, 25, 90);

const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 200);

scene.add(new THREE.AmbientLight(0xffffff, 0.8));
const sun = new THREE.DirectionalLight(0xffffff, 1.2);
sun.position.set(10, 20, 8);
scene.add(sun);

const buildArena = () => {
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(ARENA_RADIUS, 96),
    new THREE.MeshBasicMaterial({ color: palette.background })
  );
  floor.rotation.x = -Math.PI / 2;

  const ringRadii = Array.from({ length: 5 }, (_, i) => ((i + 1) * ARENA_RADIUS) / 6);
  const ringPoints = ringRadii.flatMap((r) =>
    Array.from({ length: 96 }, (_, i) => {
      const a0 = (i / 96) * Math.PI * 2;
      const a1 = ((i + 1) / 96) * Math.PI * 2;
      return [
        new THREE.Vector3(Math.cos(a0) * r, 0.01, Math.sin(a0) * r),
        new THREE.Vector3(Math.cos(a1) * r, 0.01, Math.sin(a1) * r),
      ];
    }).flat()
  );
  const spokePoints = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return [
      new THREE.Vector3(0, 0.01, 0),
      new THREE.Vector3(Math.cos(a) * ARENA_RADIUS, 0.01, Math.sin(a) * ARENA_RADIUS),
    ];
  }).flat();

  const rings = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(ringPoints),
    new THREE.LineBasicMaterial({ color: palette.grid1 })
  );
  const spokes = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(spokePoints),
    new THREE.LineBasicMaterial({ color: palette.grid2 })
  );
  const edge = new THREE.Mesh(
    new THREE.TorusGeometry(ARENA_RADIUS, 0.2, 8, 128),
    new THREE.MeshBasicMaterial({ color: palette.accent })
  );
  edge.rotation.x = Math.PI / 2;
  edge.position.y = 0.2;

  const arena = new THREE.Group();
  arena.add(floor, rings, spokes, edge);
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

const buildWorld = () => {
  clearMeshes(enemyMeshes);
  clearMeshes(bulletMeshes);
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

const syncEntities = (meshes, entities, create, y, onUpdate) => {
  const aliveIds = new Set(entities.map((e) => e.id));
  meshes.forEach((mesh, id) => {
    if (!aliveIds.has(id)) {
      scene.remove(mesh);
      meshes.delete(id);
    }
  });
  entities.forEach((entity) => {
    const existing = meshes.get(entity.id);
    const mesh = existing ?? create(THREE);
    if (!existing) {
      meshes.set(entity.id, mesh);
      scene.add(mesh);
    }
    mesh.position.set(entity.x, y, entity.z);
    onUpdate(mesh);
  });
};

const syncScene = () => {
  const { player } = state;
  playerMesh.position.set(player.x, 0, player.z);
  playerMesh.rotation.y = player.yaw;
  const target = new THREE.Vector3(player.x, 0, player.z);
  syncEntities(enemyMeshes, state.enemies, theme.createEnemy, 0, (mesh) => mesh.lookAt(target));
  syncEntities(bulletMeshes, state.bullets, theme.createBullet, BULLET_HEIGHT, () => {});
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

const updateHud = () => {
  hud.score.textContent = state.score;
  hud.wave.textContent = state.wave;
  hud.time.textContent = Math.floor(state.elapsed);
  hud.enemies.textContent = state.enemies.length;
};

const showOverlays = () => {
  const dead = state.status === 'dead';
  playOverlay.classList.toggle('hidden', locked || dead);
  gameOverOverlay.classList.toggle('hidden', !dead);
  hud.finalScore.textContent = state.score;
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
  const dt = Math.min((now - lastTime) / 1000, MAX_DT);
  lastTime = now;
  if (locked && state.status === 'playing') {
    const previousStatus = state.status;
    state = step(state, dt, readInput());
    if (state.status !== previousStatus) showOverlays();
  }
  syncScene();
  updateCamera();
  updateHud();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
};

window.__game = { getState: () => state };

resize();
buildWorld();
showOverlays();
requestAnimationFrame(frame);
