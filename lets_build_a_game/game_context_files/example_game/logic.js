function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 0xffffffff;
  };
}

function advanceRng(seed) {
  return (seed * 1664525 + 1013904223) >>> 0;
}

function rngValue(seed) {
  const rng = mulberry32(seed);
  return rng();
}

const SPAWN_INTERVAL = 3;
const WAVE_INTERVAL = 10;
export const WORLD_RADIUS = 150;

export function waveSize(wave) {
  return 2 ** (wave - 1);
}

function waveAt(elapsed) {
  return Math.floor(elapsed / WAVE_INTERVAL) + 1;
}

function generateObstacles(seed) {
  const obstacles = [];
  let s = seed;
  while (obstacles.length < 48) {
    const angle = rngValue(s) * Math.PI * 2;
    s = advanceRng(s);
    const r = 4 + rngValue(s) * (WORLD_RADIUS - 5 - 4);
    s = advanceRng(s);
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    const dist = Math.sqrt(x * x + z * z);
    if (dist >= 4 && dist <= WORLD_RADIUS - 5) {
      obstacles.push({ x, z });
    }
  }
  return { obstacles, seed: s };
}

function spawnEnemiesForWave(wave, count, seed, nextId, centerX, centerZ) {
  const enemies = [];
  let s = seed;
  let id = nextId;
  for (let i = 0; i < count; i++) {
    const angle = rngValue(s) * Math.PI * 2;
    s = advanceRng(s);
    const spawn = clampArena(
      centerX + Math.cos(angle) * 30,
      centerZ + Math.sin(angle) * 30,
      WORLD_RADIUS,
    );
    enemies.push({ id: id++, x: spawn.x, z: spawn.z });
  }
  return { enemies, seed: s, nextId: id };
}

export function createGame(seed = 1, colliders = []) {
  const { obstacles, seed: seedAfterObs } = generateObstacles(seed);
  const { enemies, seed: seedAfterSpawn, nextId } = spawnEnemiesForWave(
    1,
    waveSize(1),
    seedAfterObs,
    1,
    0,
    0,
  );
  return {
    status: 'playing',
    elapsed: 0,
    wave: 1,
    score: 0,
    rngSeed: seedAfterSpawn,
    nextId,
    player: { x: 0, z: 0, yaw: 0, cooldown: 0 },
    enemies,
    bullets: [],
    obstacles,
    colliders,
  };
}

function length2(x, z) {
  return Math.sqrt(x * x + z * z);
}

function pushOutOfCircles(px, pz, entityRadius, circles, circleRadius) {
  let x = px;
  let z = pz;
  for (const c of circles) {
    const dx = x - c.x;
    const dz = z - c.z;
    const dist = length2(dx, dz);
    const minDist = entityRadius + (c.radius ?? circleRadius);
    if (dist < minDist && dist > 0) {
      const nx = dx / dist;
      const nz = dz / dist;
      x = c.x + nx * minDist;
      z = c.z + nz * minDist;
    } else if (dist === 0) {
      x = c.x + minDist;
    }
  }
  return { x, z };
}

function clampArena(x, z, radius) {
  const dist = length2(x, z);
  if (dist > radius) {
    return { x: (x / dist) * radius, z: (z / dist) * radius };
  }
  return { x, z };
}

export function step(state, dt, input) {
  if (state.status === 'dead') return state;

  const { obstacles, colliders, score, wave, elapsed, rngSeed, nextId } = state;

  const newElapsed = elapsed + dt;

  let newWave = wave;
  let newRngSeed = rngSeed;
  let newNextId = nextId;
  let spawnedEnemies = [];

  const firstTick = Math.floor(elapsed / SPAWN_INTERVAL) + 1;
  const lastTick = Math.floor(newElapsed / SPAWN_INTERVAL);
  for (let tick = firstTick; tick <= lastTick; tick++) {
    const tickWave = waveAt(tick * SPAWN_INTERVAL);
    const result = spawnEnemiesForWave(
      tickWave,
      waveSize(tickWave),
      newRngSeed,
      newNextId,
      state.player.x,
      state.player.z,
    );
    spawnedEnemies = spawnedEnemies.concat(result.enemies);
    newRngSeed = result.seed;
    newNextId = result.nextId;
  }
  newWave = waveAt(newElapsed);

  const { moveX, moveZ, yaw, shoot } = input;

  const sinYaw = Math.sin(yaw);
  const cosYaw = Math.cos(yaw);
  const worldMoveX = moveX * cosYaw + moveZ * sinYaw;
  const worldMoveZ = -moveX * sinYaw + moveZ * cosYaw;

  const moveLen = length2(worldMoveX, worldMoveZ);
  const normX = moveLen > 0 ? worldMoveX / moveLen : 0;
  const normZ = moveLen > 0 ? worldMoveZ / moveLen : 0;

  let px = state.player.x + normX * 8 * dt;
  let pz = state.player.z + normZ * 8 * dt;

  const pushed = pushOutOfCircles(px, pz, 0.5, obstacles, 1.2);
  px = pushed.x;
  pz = pushed.z;

  const colliderPushed = pushOutOfCircles(px, pz, 0.5, colliders, 0);
  px = colliderPushed.x;
  pz = colliderPushed.z;

  const clamped = clampArena(px, pz, WORLD_RADIUS);
  px = clamped.x;
  pz = clamped.z;

  let cooldown = Math.max(0, state.player.cooldown - dt);
  let newBullets = state.bullets
    .map(b => ({ ...b, x: b.x + b.dx * 30 * dt, z: b.z + b.dz * 30 * dt, ttl: b.ttl - dt }))
    .filter(b => b.ttl > 0);

  newBullets = newBullets.filter(b => {
    for (const obs of obstacles) {
      const dist = length2(b.x - obs.x, b.z - obs.z);
      if (dist < 1.2) return false;
    }
    for (const collider of colliders) {
      const dist = length2(b.x - collider.x, b.z - collider.z);
      if (dist < collider.radius) return false;
    }
    return true;
  });

  let newScore = score;
  let survivingEnemies = [...state.enemies, ...spawnedEnemies];

  if (survivingEnemies.length > 64) {
    survivingEnemies = survivingEnemies.slice(0, 64);
  }

  const killedEnemyIds = new Set();
  const usedBulletIds = new Set();

  for (const b of newBullets) {
    for (const e of survivingEnemies) {
      if (killedEnemyIds.has(e.id) || usedBulletIds.has(b.id)) continue;
      const dist = length2(b.x - e.x, b.z - e.z);
      if (dist < 0.6) {
        killedEnemyIds.add(e.id);
        usedBulletIds.add(b.id);
        newScore += 10;
      }
    }
  }

  newBullets = newBullets.filter(b => !usedBulletIds.has(b.id));
  survivingEnemies = survivingEnemies.filter(e => !killedEnemyIds.has(e.id));

  const movedEnemies = survivingEnemies.map(e => {
    const enemyWave = newWave;
    const speed = 2.5 * (1.05 ** (enemyWave - 1));
    const dx = px - e.x;
    const dz = pz - e.z;
    const dist = length2(dx, dz);
    if (dist === 0) return e;
    const nx = dx / dist;
    const nz = dz / dist;
    let ex = e.x + nx * speed * dt;
    let ez = e.z + nz * speed * dt;
    const epushed = pushOutOfCircles(ex, ez, 0.6, obstacles, 1.2);
    ex = epushed.x;
    ez = epushed.z;
    const colliderPushed = pushOutOfCircles(ex, ez, 0.6, colliders, 0);
    ex = colliderPushed.x;
    ez = colliderPushed.z;
    return { ...e, x: ex, z: ez };
  });

  let newBulletId = newNextId;
  if (shoot && cooldown === 0) {
    const bDx = -Math.sin(yaw);
    const bDz = -Math.cos(yaw);
    newBullets = [...newBullets, { id: newBulletId++, x: px, z: pz, dx: bDx, dz: bDz, ttl: 1.5 }];
    newNextId = newBulletId;
    cooldown = 0.2;
  }

  for (const e of movedEnemies) {
    const dist = length2(px - e.x, pz - e.z);
    if (dist < 0.5 + 0.6) {
      return {
        ...state,
        status: 'dead',
        elapsed: newElapsed,
        wave: newWave,
        score: newScore,
        rngSeed: newRngSeed,
        nextId: newNextId,
        player: { x: px, z: pz, yaw, cooldown },
        enemies: movedEnemies,
        bullets: newBullets,
        obstacles,
        colliders,
      };
    }
  }

  return {
    status: 'playing',
    elapsed: newElapsed,
    wave: newWave,
    score: newScore,
    rngSeed: newRngSeed,
    nextId: newNextId,
    player: { x: px, z: pz, yaw, cooldown },
    enemies: movedEnemies,
    bullets: newBullets,
    obstacles,
    colliders,
  };
}
