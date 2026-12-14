const ARENA_RADIUS = 30;
const FIREFLY_COUNT = 40;
const GOLDEN_ANGLE = 2.39996;

const lambert = (THREE, color, emissive = color, intensity = 0.25) =>
  new THREE.MeshLambertMaterial({ color, emissive, emissiveIntensity: intensity, flatShading: true });

const makeMaterials = (THREE, palette) => ({
  ground: new THREE.MeshLambertMaterial({ color: palette.ground }),
  arena: new THREE.MeshLambertMaterial({ color: palette.arena, emissive: '#123d36', emissiveIntensity: 0.5 }),
  edge: new THREE.MeshBasicMaterial({ color: palette.accent }),
  trunk: lambert(THREE, '#8a5a8f', '#3a1d40'),
  mint: lambert(THREE, palette.mint, '#1f8f6b', 0.35),
  lavender: lambert(THREE, palette.lavender, '#6a4fd0', 0.35),
  peach: lambert(THREE, palette.peach, '#d0603a', 0.35),
  pink: lambert(THREE, palette.pink, '#d03f86', 0.45),
  mushroomStem: lambert(THREE, '#fff1d8', '#d8c2a0', 0.3),
  gold: new THREE.MeshBasicMaterial({ color: palette.accent }),
  island: lambert(THREE, '#3b3f8f', '#1a1d55', 0.4),
  islandTop: lambert(THREE, '#4bb89a', '#1f6a55', 0.35),
  rocket: lambert(THREE, '#f5f2ff', '#a9a4d8', 0.35),
  rocketRed: lambert(THREE, '#ff6b6b', '#c02a3a', 0.5),
  window: new THREE.MeshBasicMaterial({ color: '#8ff3ff' }),
  pond: new THREE.MeshBasicMaterial({ color: '#58e6ff', transparent: true, opacity: 0.8 }),
  halo: new THREE.MeshBasicMaterial({ color: '#ffe68a', transparent: true, opacity: 0.18, depthWrite: false }),
  moon: new THREE.MeshBasicMaterial({ color: '#fff3c4' }),
  firefly: new THREE.MeshBasicMaterial({ color: '#fff27a' }),
  bunny: lambert(THREE, '#ffffff', '#d8d0ff', 0.35),
  dark: new THREE.MeshBasicMaterial({ color: '#141022' }),
});

const makeGeometries = (THREE) => ({
  trunk: new THREE.CylinderGeometry(0.25, 0.4, 3, 6),
  crown: new THREE.IcosahedronGeometry(1.6, 0),
  cone: new THREE.ConeGeometry(1.3, 3.2, 6),
  bush: new THREE.IcosahedronGeometry(1, 0),
  stem: new THREE.CylinderGeometry(0.035, 0.05, 1, 5),
  petal: new THREE.IcosahedronGeometry(0.28, 0),
  capStem: new THREE.CylinderGeometry(0.22, 0.3, 1, 7),
  cap: new THREE.SphereGeometry(0.8, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2),
  dot: new THREE.SphereGeometry(0.12, 6, 4),
  island: new THREE.ConeGeometry(4, 5, 7),
  islandTop: new THREE.CylinderGeometry(4, 4, 0.6, 7),
  halo: new THREE.SphereGeometry(1, 12, 8),
  firefly: new THREE.SphereGeometry(0.07, 6, 4),
  ball: new THREE.SphereGeometry(1, 10, 8),
});

const at = (object, x, y, z, scale = 1) => {
  object.position.set(x, y, z);
  object.scale.setScalar(scale);
  return object;
};

const polar = (angle, radius) => [Math.cos(angle) * radius, Math.sin(angle) * radius];

const createAnimated = (THREE, animate) => {
  const group = new THREE.Group();
  group.userData.animate = animate(group);
  return group;
};

const swaying = (THREE, phase, amount, build) => {
  const root = new THREE.Group();
  const visual = new THREE.Group();
  build(visual);
  root.add(visual);
  root.userData.animate = (seconds) => {
    visual.rotation.z = Math.sin(seconds * 1.2 + phase) * amount;
    visual.rotation.x = Math.cos(seconds * 0.9 + phase) * amount * 0.6;
  };
  return root;
};

const createTree = (THREE, g, m, crownMaterial, phase) =>
  swaying(THREE, phase, 0.05, (visual) => {
    visual.add(
      at(new THREE.Mesh(g.trunk, m.trunk), 0, 1.5, 0),
      at(new THREE.Mesh(g.crown, crownMaterial), 0, 3.6, 0),
      at(new THREE.Mesh(g.crown, crownMaterial), 0.9, 3.1, 0.3, 0.6)
    );
  });

const createPine = (THREE, g, m, phase) =>
  swaying(THREE, phase, 0.04, (visual) => {
    visual.add(at(new THREE.Mesh(g.trunk, m.trunk), 0, 0.8, 0, 0.6), at(new THREE.Mesh(g.cone, m.mint), 0, 2.8, 0));
  });

const createFlower = (THREE, g, m, petalMaterial, phase) =>
  swaying(THREE, phase, 0.18, (visual) => {
    const height = 0.9 + (phase % 1) * 0.6;
    const stem = at(new THREE.Mesh(g.stem, m.mint), 0, height / 2, 0);
    stem.scale.set(1, height, 1);
    visual.add(stem, at(new THREE.Mesh(g.petal, petalMaterial), 0, height, 0, 1.2), at(new THREE.Mesh(g.dot, m.gold), 0, height + 0.2, 0, 0.9));
  });

const createMushroom = (THREE, g, m, scale, phase) => {
  const root = new THREE.Group();
  const visual = new THREE.Group();
  visual.add(
    at(new THREE.Mesh(g.capStem, m.mushroomStem), 0, 0.5, 0),
    at(new THREE.Mesh(g.cap, m.pink), 0, 0.95, 0),
    at(new THREE.Mesh(g.dot, m.mushroomStem), 0.35, 1.4, 0.2),
    at(new THREE.Mesh(g.dot, m.mushroomStem), -0.3, 1.45, -0.15),
    at(new THREE.Mesh(g.halo, m.halo), 0, 1.1, 0, 1.1)
  );
  root.add(visual);
  root.scale.setScalar(scale);
  root.userData.animate = (seconds) => {
    const squash = Math.sin(seconds * 1.6 + phase);
    visual.scale.set(1 + squash * 0.04, 1 - squash * 0.04, 1 + squash * 0.04);
  };
  return root;
};

const createBush = (THREE, g, m, material, scale) => {
  const bush = new THREE.Group();
  bush.add(
    at(new THREE.Mesh(g.bush, material), 0, 0.5, 0),
    at(new THREE.Mesh(g.bush, material), 0.8, 0.35, 0.2, 0.7),
    at(new THREE.Mesh(g.bush, material), -0.7, 0.3, -0.1, 0.6)
  );
  bush.scale.setScalar(scale);
  return bush;
};

const createCandyTree = (THREE, g, m) => {
  const root = new THREE.Group();
  const visual = new THREE.Group();
  const trunk = at(new THREE.Mesh(g.trunk, m.trunk), 0, 4.5, 0);
  trunk.scale.set(2.2, 3, 2.2);
  const balls = [
    [0, 10.5, 0, 3.4, m.pink],
    [2.6, 9.2, 1.2, 2.3, m.peach],
    [-2.5, 9.4, -0.8, 2.4, m.lavender],
    [0.8, 12.6, -0.6, 2, m.pink],
  ];
  const bulbs = Array.from({ length: 10 }, (_, index) => {
    const [x, z] = polar(index * GOLDEN_ANGLE, 3.2);
    return at(new THREE.Mesh(g.dot, m.gold), x, 9.5 + (index % 4) * 0.9, z, 2.2);
  });
  visual.add(trunk, ...balls.map(([x, y, z, s, mat]) => at(new THREE.Mesh(g.ball, mat), x, y, z, s)), ...bulbs, at(new THREE.Mesh(g.halo, m.halo), 0, 10.5, 0, 6));
  root.add(visual);
  root.userData.animate = (seconds) => {
    visual.rotation.z = Math.sin(seconds * 0.6) * 0.02;
    bulbs.forEach((bulb, index) => bulb.scale.setScalar(2 + Math.sin(seconds * 3 + index) * 0.6));
  };
  return root;
};

const createRocket = (THREE, g, m) => {
  const rocket = new THREE.Group();
  const body = at(new THREE.Mesh(g.ball, m.rocket), 0, 3, 0);
  body.scale.set(1.4, 3, 1.4);
  const nose = at(new THREE.Mesh(g.cone, m.rocketRed), 0, 6.6, 0, 0.75);
  const fins = [0, 1, 2].map((index) => {
    const [x, z] = polar((index * Math.PI * 2) / 3, 1.3);
    const fin = at(new THREE.Mesh(g.cone, m.rocketRed), x, 0.9, z);
    fin.scale.set(0.35, 0.5, 0.35);
    return fin;
  });
  const porthole = at(new THREE.Mesh(g.ball, m.window), 0, 3.8, 1.25, 0.45);
  porthole.scale.z = 0.2;
  rocket.add(body, nose, ...fins, porthole, at(new THREE.Mesh(g.halo, m.halo), 0, 3.8, 1.3, 0.9));
  rocket.rotation.z = 0.12;
  return rocket;
};

const createPond = (THREE, g, m) => {
  const root = new THREE.Group();
  const water = new THREE.Mesh(new THREE.CircleGeometry(3.4, 20), m.pond);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.04;
  const glow = at(new THREE.Mesh(g.halo, m.halo), 0, 0, 0, 3.6);
  glow.scale.y = 0.6;
  root.add(water, glow);
  root.userData.animate = (seconds) => {
    glow.scale.set(3.6 + Math.sin(seconds * 1.5) * 0.25, 0.6, 3.6 + Math.sin(seconds * 1.5) * 0.25);
  };
  return root;
};

const createIsland = (THREE, g, m, phase) => {
  const root = new THREE.Group();
  const visual = new THREE.Group();
  const rock = at(new THREE.Mesh(g.island, m.island), 0, -2.5, 0);
  rock.rotation.x = Math.PI;
  visual.add(rock, at(new THREE.Mesh(g.islandTop, m.islandTop), 0, 0.3, 0), at(new THREE.Mesh(g.cone, m.mint), 1, 2.1, 0.5, 0.7), at(new THREE.Mesh(g.crown, m.lavender), -1.4, 2, -0.4, 0.8));
  root.add(visual);
  root.userData.animate = (seconds) => {
    visual.position.y = Math.sin(seconds * 0.5 + phase) * 0.8;
    visual.rotation.y = seconds * 0.03 + phase;
  };
  return root;
};

const createBunny = (THREE, g, m, phase) => {
  const root = new THREE.Group();
  const visual = new THREE.Group();
  const ear = (side) => {
    const e = at(new THREE.Mesh(g.ball, m.bunny), side * 0.15, 1.25, 0);
    e.scale.set(0.09, 0.32, 0.06);
    e.rotation.z = -side * 0.2;
    return e;
  };
  visual.add(
    at(new THREE.Mesh(g.ball, m.bunny), 0, 0.45, 0, 0.42),
    at(new THREE.Mesh(g.ball, m.bunny), 0, 0.92, 0.12, 0.3),
    ear(-1),
    ear(1),
    at(new THREE.Mesh(g.ball, m.dark), -0.11, 0.98, 0.38, 0.05),
    at(new THREE.Mesh(g.ball, m.dark), 0.11, 0.98, 0.38, 0.05),
    at(new THREE.Mesh(g.ball, m.pink), 0, 0.88, 0.41, 0.05)
  );
  root.add(visual);
  root.userData.animate = (seconds) => {
    const hop = Math.max(0, Math.sin(seconds * 3.2 + phase));
    visual.position.y = hop * 0.6;
    visual.scale.set(1 + (1 - hop) * 0.08, 1 - (1 - hop) * 0.1, 1);
  };
  return root;
};

const createFireflies = (THREE, g, m) => {
  const flies = new THREE.InstancedMesh(g.firefly, m.firefly, FIREFLY_COUNT);
  const dummy = new THREE.Object3D();
  const seeds = Array.from({ length: FIREFLY_COUNT }, (_, index) => ({
    angle: index * GOLDEN_ANGLE,
    radius: 8 + ((index * 7.3) % 30),
    height: 1 + (index % 5) * 0.7,
    speed: 0.15 + (index % 3) * 0.08,
  }));
  flies.frustumCulled = false;
  flies.userData.animate = (seconds) => {
    seeds.forEach(({ angle, radius, height, speed }, index) => {
      const a = angle + seconds * speed;
      dummy.position.set(Math.cos(a) * radius, height + Math.sin(seconds * 1.3 + index) * 0.6, Math.sin(a) * radius);
      dummy.scale.setScalar(1 + Math.sin(seconds * 4 + index * 2) * 0.5);
      dummy.updateMatrix();
      flies.setMatrixAt(index, dummy.matrix);
    });
    flies.instanceMatrix.needsUpdate = true;
  };
  flies.userData.animate(0);
  return flies;
};

const ringPlacements = (count, radius, spread, offset) =>
  Array.from({ length: count }, (_, index) => {
    const angle = index * ((Math.PI * 2) / count) + offset + Math.sin(index * 3.1) * 0.2;
    return polar(angle, radius + Math.abs(Math.sin(index * 1.7)) * spread);
  });

export const buildScenery = (THREE, palette) => {
  const g = makeGeometries(THREE);
  const m = makeMaterials(THREE, palette);
  const world = new THREE.Group();
  const animated = [];
  const add = (object) => {
    world.add(object);
    if (object.userData.animate) animated.push(object);
    return object;
  };

  const ground = new THREE.Mesh(new THREE.CircleGeometry(140, 32), m.ground);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  const arena = new THREE.Mesh(new THREE.CircleGeometry(ARENA_RADIUS, 48), m.arena);
  arena.rotation.x = -Math.PI / 2;
  const edge = new THREE.Mesh(new THREE.TorusGeometry(ARENA_RADIUS, 0.15, 6, 72), m.edge);
  edge.rotation.x = Math.PI / 2;
  edge.position.y = 0.1;
  world.add(ground, arena, edge);

  add(at(createCandyTree(THREE, g, m), 0, 0, -44));
  add(at(createRocket(THREE, g, m), -18, 0, -38));
  add(at(createPond(THREE, g, m), 16, 0, -36));
  add(at(new THREE.Mesh(g.halo, m.moon), 30, 40, -110, 7));

  ringPlacements(26, 35, 9, 0.1).forEach(([x, z], index) => {
    const crown = [m.mint, m.lavender, m.peach][index % 3];
    add(at(index % 3 === 1 ? createPine(THREE, g, m, index) : createTree(THREE, g, m, crown, index), x, 0, z, 0.8 + (index % 4) * 0.15));
  });
  ringPlacements(18, 32.5, 2, 0.3).forEach(([x, z], index) => {
    add(at(createBush(THREE, g, m, [m.mint, m.lavender][index % 2], 0.9 + (index % 3) * 0.2), x, 0, z));
  });
  ringPlacements(40, 31.2, 3, 0.5).forEach(([x, z], index) => {
    add(at(createFlower(THREE, g, m, [m.pink, m.peach, m.lavender][index % 3], index * 1.37), x, 0, z));
  });
  ringPlacements(10, 33, 4, 0.9).forEach(([x, z], index) => {
    add(at(createMushroom(THREE, g, m, 0.9 + (index % 3) * 0.5, index), x, 0, z));
  });
  [
    [-40, 14, -70, 1.4],
    [45, 18, -60, 1.1],
    [-65, 20, 10, 1.2],
    [60, 12, 30, 1],
    [10, 24, 75, 1.3],
  ].forEach(([x, y, z, scale], index) => add(at(createIsland(THREE, g, m, index * 1.3), x, y, z, scale)));
  [
    [-6, -32],
    [7, -32.5],
  ].forEach(([x, z], index) => add(at(createBunny(THREE, g, m, index * 1.7), x, 0, z)));
  add(createFireflies(THREE, g, m));

  return {
    world,
    animate: (seconds) => animated.forEach((object) => object.userData.animate(seconds)),
  };
};
