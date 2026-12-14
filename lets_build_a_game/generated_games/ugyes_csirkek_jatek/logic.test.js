import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step, waveSize, WORLD_RADIUS } from './logic.js';

function deepFreeze(obj) {
  if (obj === null || typeof obj !== 'object') return obj;
  Object.getOwnPropertyNames(obj).forEach(name => deepFreeze(obj[name]));
  return Object.freeze(obj);
}

function stepN(state, dt, input, n) {
  let s = state;
  for (let i = 0; i < n; i++) s = step(s, dt, input);
  return s;
}

const noInput = { moveX: 0, moveZ: 0, yaw: 0, shoot: false };

describe('waveSize', () => {
  it('wave 1 = 1', () => assert.equal(waveSize(1), 1));
  it('wave 2 = 2', () => assert.equal(waveSize(2), 2));
  it('wave 3 = 4', () => assert.equal(waveSize(3), 4));
  it('wave 4 = 8', () => assert.equal(waveSize(4), 8));
});

describe('createGame', () => {
  it('returns playing status', () => {
    const s = createGame();
    assert.equal(s.status, 'playing');
  });
  it('has 48 obstacles', () => {
    assert.equal(createGame().obstacles.length, 48);
  });
  it('obstacles inside arena radius', () => {
    createGame().obstacles.forEach(o => {
      const d = Math.sqrt(o.x * o.x + o.z * o.z);
      assert.ok(d <= 145, `obstacle too far: ${d}`);
    });
  });
  it('obstacles not too close to origin', () => {
    createGame().obstacles.forEach(o => {
      const d = Math.sqrt(o.x * o.x + o.z * o.z);
      assert.ok(d >= 4, `obstacle too close to origin: ${d}`);
    });
  });
  it('wave 1 enemy present at start (elapsed=0)', () => {
    const s = createGame();
    assert.ok(s.enemies.length >= 1, 'wave 1 must spawn at least 1 enemy');
  });
  it('elapsed starts at 0', () => assert.equal(createGame().elapsed, 0));
  it('score starts at 0', () => assert.equal(createGame().score, 0));
  it('wave starts at 1', () => assert.equal(createGame().wave, 1));
  it('defaults to an empty collider array', () => {
    assert.deepEqual(createGame().colliders, []);
  });
  it('keeps the supplied collider array', () => {
    const colliders = [{ x: 0, z: 0, radius: 2 }];
    assert.equal(createGame(1, colliders).colliders, colliders);
  });
});

describe('determinism', () => {
  it('same seed produces same obstacle layout', () => {
    const a = createGame(42);
    const b = createGame(42);
    assert.deepEqual(a.obstacles, b.obstacles);
  });
  it('different seeds differ', () => {
    const a = createGame(1);
    const b = createGame(2);
    assert.notDeepEqual(a.obstacles, b.obstacles);
  });
  it('step is deterministic', () => {
    const s = createGame(1);
    const a = step(s, 0.016, noInput);
    const b = step(s, 0.016, noInput);
    assert.deepEqual(a, b);
  });
});

describe('immutability', () => {
  it('step does not mutate input state', () => {
    const s = deepFreeze(createGame(1));
    assert.doesNotThrow(() => step(s, 0.016, noInput));
  });
});

describe('wave spawning', () => {
  it('wave 1: 1 enemy at t=0', () => {
    const s = createGame(1);
    assert.equal(s.enemies.length, 1);
  });

  const emptyAt = (elapsed, wave) => {
    const s = createGame(1);
    return { ...s, enemies: [], elapsed, wave };
  };

  it('no spawn before the first 3s tick', () => {
    const s = step(emptyAt(0, 1), 0.1, noInput);
    assert.equal(s.enemies.length, 0);
  });

  it('spawns 1 enemy when crossing 3s', () => {
    const s = step(emptyAt(2.9, 1), 0.2, noInput);
    assert.equal(s.enemies.length, 1);
  });

  it('spawns every 3s for 9s: 3 enemies at wave 1', () => {
    const s = stepN(emptyAt(0, 1), 0.1, noInput, 91);
    assert.equal(s.enemies.length, 3);
  });

  it('wave 2 starts at 10s', () => {
    assert.equal(step(emptyAt(9.9, 1), 0.2, noInput).wave, 2);
  });

  it('spawns 2 enemies per tick in wave 2', () => {
    const s = step(emptyAt(11.9, 2), 0.2, noInput);
    assert.equal(s.enemies.length, waveSize(2));
  });

  it('spawns 4 enemies per tick in wave 3', () => {
    const s = step(emptyAt(20.9, 3), 0.2, noInput);
    assert.equal(s.enemies.length, waveSize(3));
  });
});

describe('enemy cap', () => {
  it('alive enemies capped at 64', () => {
    let s = createGame(1);
    const manyEnemies = Array.from({ length: 100 }, (_, i) => ({ id: i + 100, x: 0, z: -20 }));
    s = { ...s, enemies: manyEnemies };
    s = step(s, 0.016, noInput);
    assert.ok(s.enemies.length <= 64);
  });
});

describe('player movement', () => {
  it('moves forward (moveZ=-1, yaw=0 faces -z)', () => {
    const s = createGame(1);
    const s2 = step(s, 1, { moveX: 0, moveZ: -1, yaw: 0, shoot: false });
    assert.ok(s2.player.z < s.player.z, 'player should move in -z direction');
  });

  it('arena clamp: player stays within WORLD_RADIUS', () => {
    let s = createGame(1);
    s = { ...s, player: { ...s.player, x: 149.9, z: 0 } };
    s = step(s, 1, { moveX: 1, moveZ: 0, yaw: 0, shoot: false });
    const d = Math.sqrt(s.player.x ** 2 + s.player.z ** 2);
    assert.ok(d <= WORLD_RADIUS + 0.001, `player out of arena: ${d}`);
  });

  it('spawns enemies around a player far from the origin', () => {
    let s = createGame(1);
    s = { ...s, elapsed: 2.98, player: { ...s.player, x: 100, z: 0 } };
    const firstSpawnedId = s.nextId;
    const s2 = step(s, 0.04, noInput);
    const spawnedEnemy = s2.enemies.find(enemy => enemy.id >= firstSpawnedId);
    assert.ok(spawnedEnemy, 'expected an enemy to spawn');
    const distance = Math.hypot(spawnedEnemy.x - s.player.x, spawnedEnemy.z - s.player.z);
    assert.ok(distance >= 29 && distance <= 30.5, `enemy spawned at distance ${distance}`);
  });
});

describe('obstacle collision', () => {
  it('player pushed out of obstacle', () => {
    const s = createGame(1);
    const obs = s.obstacles[0];
    const playerInObs = { ...s.player, x: obs.x, z: obs.z };
    const s2 = step({ ...s, player: playerInObs }, 0.016, noInput);
    const dx = s2.player.x - obs.x;
    const dz = s2.player.z - obs.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    assert.ok(dist >= 0.5 + 1.2 - 0.01, `player inside obstacle: dist=${dist}`);
  });
});

describe('world collider collision', () => {
  const colliders = [{ x: 0, z: 0, radius: 2 }];

  it('pushes the player out by the collider radius plus player radius', () => {
    const s = createGame(1, colliders);
    const s2 = step(s, 0.016, noInput);
    assert.ok(Math.hypot(s2.player.x, s2.player.z) >= 2.5 - 0.01);
  });

  it('pushes enemies out by the collider radius plus enemy radius', () => {
    const s = {
      ...createGame(1, colliders),
      enemies: [{ id: 999, x: 0, z: 0 }],
    };
    const s2 = step(s, 0.016, noInput);
    assert.ok(Math.hypot(s2.enemies[0].x, s2.enemies[0].z) >= 2.6 - 0.01);
  });

  it('removes bullets inside a collider', () => {
    const s = {
      ...createGame(1, colliders),
      bullets: [{ id: 500, x: 0, z: 0, dx: 0, dz: 0, ttl: 1 }],
    };
    assert.equal(step(s, 0.016, noInput).bullets.length, 0);
  });

  it('preserves colliders in playing and dead states', () => {
    const s = createGame(1, colliders);
    assert.equal(step(s, 0.016, noInput).colliders, colliders);

    const stateWithCloseEnemy = {
      ...s,
      enemies: [{ id: 999, x: 2.5, z: 0.9 }],
    };
    const deadState = step(stateWithCloseEnemy, 0.016, noInput);
    assert.equal(deadState.status, 'dead');
    assert.equal(deadState.colliders, colliders);
  });
});

describe('shooting', () => {
  it('shoot fires a bullet', () => {
    const s = createGame(1);
    const s2 = step(s, 0.016, { moveX: 0, moveZ: 0, yaw: 0, shoot: true });
    assert.equal(s2.bullets.length, 1);
  });

  it('bullet has correct direction (yaw=0 -> dx=0, dz negative)', () => {
    const s = createGame(1);
    const s2 = step(s, 0.016, { moveX: 0, moveZ: 0, yaw: 0, shoot: true });
    const b = s2.bullets[0];
    assert.ok(Math.abs(b.dx) < 0.01, `dx should be ~0, got ${b.dx}`);
    assert.ok(b.dz < 0, `dz should be negative, got ${b.dz}`);
  });

  it('fire cooldown prevents double-shot within 0.2s', () => {
    let s = createGame(1);
    s = step(s, 0.016, { moveX: 0, moveZ: 0, yaw: 0, shoot: true });
    assert.equal(s.bullets.length, 1);
    s = step(s, 0.016, { moveX: 0, moveZ: 0, yaw: 0, shoot: true });
    assert.equal(s.bullets.length <= 1, true, 'second shot should be blocked by cooldown');
  });

  it('can shoot again after cooldown expires', () => {
    let s = createGame(1);
    s = step(s, 0.016, { moveX: 0, moveZ: 0, yaw: 0, shoot: true });
    assert.equal(s.bullets.length, 1);
    s = step(s, 0.3, { moveX: 0, moveZ: 0, yaw: 0, shoot: true });
    const activeBullets = s.bullets.filter(b => b.ttl > 0);
    assert.ok(activeBullets.length >= 1, 'should be able to fire again after cooldown');
  });

  it('bullet has ttl 1.5', () => {
    const s = createGame(1);
    const s2 = step(s, 0.016, { moveX: 0, moveZ: 0, yaw: 0, shoot: true });
    assert.ok(s2.bullets[0].ttl <= 1.5);
    assert.ok(s2.bullets[0].ttl > 1.4);
  });

  it('bullet expires after 1.5s', () => {
    let s = createGame(1);
    s = step(s, 0.016, { moveX: 0, moveZ: 0, yaw: 0, shoot: true });
    s = step(s, 2.0, noInput);
    assert.equal(s.bullets.length, 0);
  });
});

describe('bullet kills enemy', () => {
  it('bullet hitting enemy removes enemy and scores +10', () => {
    let s = createGame(1);
    const enemy = { id: 999, x: 10, z: 0 };
    s = {
      ...s,
      enemies: [enemy],
      bullets: [{ id: 500, x: 9, z: 0, dx: 1, dz: 0, ttl: 1.4 }],
      player: { ...s.player, x: 0, z: 0, yaw: 0, cooldown: 0 },
      score: 0,
    };
    s = step(s, 0.05, noInput);
    assert.equal(s.enemies.length, 0, 'enemy should be dead');
    assert.equal(s.score, 10, 'score should be 10');
  });
});

describe('player death', () => {
  it('enemy close to player triggers dead status', () => {
    let s = createGame(1);
    const closeEnemy = { id: 998, x: 0, z: -0.9 };
    s = { ...s, enemies: [closeEnemy] };
    const s2 = step(s, 0.016, noInput);
    assert.equal(s2.status, 'dead');
  });

  it('step returns state unchanged after dead', () => {
    let s = createGame(1);
    const closeEnemy = { id: 998, x: 0, z: -0.9 };
    s = { ...s, enemies: [closeEnemy] };
    s = step(s, 0.016, noInput);
    assert.equal(s.status, 'dead');
    const score = s.score;
    const elapsed = s.elapsed;
    s = step(s, 0.5, { moveX: 0, moveZ: -1, yaw: 0, shoot: true });
    assert.equal(s.status, 'dead');
    assert.equal(s.score, score);
    assert.equal(s.elapsed, elapsed);
  });
});

describe('unique ids', () => {
  it('enemies have unique ids', () => {
    const s = createGame(1);
    const ids = s.enemies.map(e => e.id);
    assert.equal(ids.length, new Set(ids).size);
  });

  it('bullets get unique ids', () => {
    let s = createGame(1);
    s = step(s, 0.016, { moveX: 0, moveZ: 0, yaw: 0, shoot: true });
    s = step(s, 0.3, { moveX: 0, moveZ: 0, yaw: 0, shoot: true });
    const ids = s.bullets.map(b => b.id);
    assert.equal(ids.length, new Set(ids).size);
  });
});
