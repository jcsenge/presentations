const ARENA_RADIUS = 30
const FIREFLY_COUNT = 40
const BUSH_COUNT = 70
const FLOWER_COUNT = 90
const ISLAND_COUNT = 7

const soft = (THREE, color, emissive = '#000000', intensity = 0) =>
  new THREE.MeshLambertMaterial({ color, emissive, emissiveIntensity: intensity })

const seeded = (seed) => {
  let value = seed
  return () => {
    value = (value * 16807) % 2147483647
    return (value - 1) / 2147483646
  }
}

const ringPoint = (random, minRadius, maxRadius, angle) => {
  const radius = minRadius + random() * (maxRadius - minRadius)
  return [Math.cos(angle) * radius, Math.sin(angle) * radius]
}

const buildGround = (THREE) => {
  const group = new THREE.Group()
  const outer = new THREE.Mesh(new THREE.CircleGeometry(160, 48), soft(THREE, '#24665f'))
  outer.rotation.x = -Math.PI / 2
  outer.position.y = -0.02
  const arena = new THREE.Mesh(new THREE.CircleGeometry(ARENA_RADIUS, 64), soft(THREE, '#3f9c86', '#1f5a4c', 0.25))
  arena.rotation.x = -Math.PI / 2
  const path = new THREE.Mesh(
    new THREE.RingGeometry(ARENA_RADIUS - 0.4, ARENA_RADIUS + 0.4, 96),
    new THREE.MeshBasicMaterial({ color: '#ffd34d' })
  )
  path.rotation.x = -Math.PI / 2
  path.position.y = 0.02
  group.add(outer, arena, path)
  return group
}

const buildRocket = (THREE) => {
  const rocket = new THREE.Group()
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2, 7, 12), soft(THREE, '#fff1e0', '#ffd9b0', 0.25))
  hull.position.y = 4.2
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3, 12), soft(THREE, '#ff7a9c', '#ff4f7a', 0.5))
  nose.position.y = 9.2
  const windowRing = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.18, 6, 16), soft(THREE, '#ffd34d', '#ffb000', 0.8))
  windowRing.position.set(0, 5.5, 1.75)
  windowRing.rotation.x = -0.08
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.62, 16), new THREE.MeshBasicMaterial({ color: '#8ff0ff' }))
  glass.position.set(0, 5.5, 1.8)
  const finMaterial = soft(THREE, '#ff7a9c', '#ff4f7a', 0.5)
  const fins = [0, 1, 2].map((index) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.4, 1.8), finMaterial)
    const angle = (index * Math.PI * 2) / 3
    fin.position.set(Math.cos(angle) * 2, 1.4, Math.sin(angle) * 2)
    fin.rotation.y = -angle
    return fin
  })
  const flame = new THREE.Mesh(
    new THREE.SphereGeometry(1.2, 12, 8),
    new THREE.MeshBasicMaterial({ color: '#ffd34d', transparent: true, opacity: 0.35, depthWrite: false })
  )
  flame.position.y = 0.4
  flame.scale.set(1.6, 0.4, 1.6)
  rocket.add(hull, nose, windowRing, glass, flame, ...fins)
  rocket.rotation.z = 0.12
  rocket.userData.animate = (seconds) => {
    const pulse = 1 + Math.sin(seconds * 3) * 0.12
    flame.scale.set(1.6 * pulse, 0.4, 1.6 * pulse)
  }
  return rocket
}

const buildPond = (THREE) => {
  const pond = new THREE.Group()
  const water = new THREE.Mesh(new THREE.CircleGeometry(4.5, 32), soft(THREE, '#5fe0ff', '#3fc8ff', 0.9))
  water.rotation.x = -Math.PI / 2
  water.position.y = 0.03
  const rim = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.35, 6, 32), soft(THREE, '#b79cff', '#7f5fe0', 0.3))
  rim.rotation.x = Math.PI / 2
  rim.position.y = 0.1
  const ripple = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 1.8, 32),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.4, depthWrite: false })
  )
  ripple.rotation.x = -Math.PI / 2
  ripple.position.y = 0.05
  const pad = new THREE.Mesh(new THREE.CircleGeometry(0.7, 10), soft(THREE, '#8ff0a0', '#40c060', 0.4))
  pad.rotation.x = -Math.PI / 2
  pad.position.set(1.8, 0.06, -1.2)
  pond.add(water, rim, ripple, pad)
  pond.userData.animate = (seconds) => {
    const wave = (seconds * 0.5) % 1
    ripple.scale.setScalar(1 + wave * 1.6)
    ripple.material.opacity = 0.45 * (1 - wave)
  }
  return pond
}

const buildGiantTree = (THREE) => {
  const tree = new THREE.Group()
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.8, 10, 10), soft(THREE, '#7a5a8c', '#3a2050', 0.3))
  trunk.position.y = 5
  const crown = new THREE.Group()
  crown.position.y = 10
  const blobMaterial = soft(THREE, '#ff9fc8', '#ff5fa0', 0.45)
  const blobGeometry = new THREE.SphereGeometry(1, 9, 6)
  ;[
    [0, 1.5, 0, 4.5],
    [3.2, 0.2, 0.5, 3],
    [-3, 0.4, -0.5, 3.2],
    [0.5, 4.5, 0.2, 3],
    [0, 0.5, 2.8, 2.8],
  ].forEach(([x, y, z, size]) => {
    const blob = new THREE.Mesh(blobGeometry, blobMaterial)
    blob.position.set(x, y, z)
    blob.scale.setScalar(size)
    crown.add(blob)
  })
  const candyGeometry = new THREE.SphereGeometry(0.45, 10, 8)
  const candyMaterials = ['#ffd34d', '#8ff0ff', '#ffffff'].map((color) => soft(THREE, color, color, 0.9))
  Array.from({ length: 14 }, (_, index) => {
    const angle = index * 2.39996
    const candy = new THREE.Mesh(candyGeometry, candyMaterials[index % 3])
    candy.position.set(Math.cos(angle) * 4.2, -0.8 + (index % 4) * 1.3, Math.sin(angle) * 3.4 + 0.5)
    return candy
  }).forEach((candy) => crown.add(candy))
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(8, 16, 12),
    new THREE.MeshBasicMaterial({ color: '#ff9fc8', transparent: true, opacity: 0.08, depthWrite: false })
  )
  halo.position.y = 1.5
  crown.add(halo)
  tree.add(trunk, crown)
  tree.userData.animate = (seconds) => {
    crown.rotation.z = Math.sin(seconds * 0.6) * 0.025
    crown.rotation.x = Math.cos(seconds * 0.5) * 0.02
  }
  return tree
}

const buildMushroom = (THREE, materials, x, z, size) => {
  const mushroom = new THREE.Group()
  const stem = new THREE.Mesh(materials.stemGeometry, materials.stem)
  stem.position.y = 0.6
  const cap = new THREE.Mesh(materials.capGeometry, materials.cap)
  cap.position.y = 1.2
  cap.scale.set(1, 0.55, 1)
  mushroom.add(stem, cap)
  mushroom.position.set(x, 0, z)
  mushroom.scale.setScalar(size)
  return mushroom
}

const buildMushrooms = (THREE) => {
  const materials = {
    stemGeometry: new THREE.CylinderGeometry(0.18, 0.25, 1.2, 8),
    capGeometry: new THREE.SphereGeometry(0.7, 12, 8),
    stem: soft(THREE, '#fff1e0', '#ffe0c0', 0.2),
    cap: soft(THREE, '#ffb27a', '#ff8a40', 0.7),
  }
  const group = new THREE.Group()
  ;[
    [-9, -37, 1.6],
    [-7.5, -35.5, 1],
    [11, -38, 1.3],
    [12.5, -36.5, 0.8],
    [-36, -6, 1.5],
    [37, 4, 1.4],
    [-24, 26, 1.2],
    [26, -24, 1.1],
  ].forEach(([x, z, size]) => group.add(buildMushroom(THREE, materials, x, z, size)))
  return group
}

const buildBushes = (THREE) => {
  const random = seeded(42)
  const geometry = new THREE.SphereGeometry(1, 7, 4)
  const material = soft(THREE, '#8ff0c0', '#3fbf80', 0.25)
  const bushes = new THREE.InstancedMesh(geometry, material, BUSH_COUNT)
  const dummy = new THREE.Object3D()
  const clusterCenters = Array.from({ length: 14 }, (_, index) => (index / 14) * Math.PI * 2 + 0.2)
  Array.from({ length: BUSH_COUNT }, (_, index) => {
    const center = clusterCenters[index % clusterCenters.length]
    const [x, z] = ringPoint(random, ARENA_RADIUS + 2.5, ARENA_RADIUS + 9, center + (random() - 0.5) * 0.25)
    const size = 0.8 + random() * 1.4
    dummy.position.set(x, size * 0.4, z)
    dummy.scale.set(size, size * 0.8, size)
    dummy.rotation.set(0, random() * Math.PI, 0)
    dummy.updateMatrix()
    return dummy.matrix.clone()
  }).forEach((matrix, index) => bushes.setMatrixAt(index, matrix))
  return bushes
}

const buildFlowers = (THREE) => {
  const random = seeded(7)
  const stemGeometry = new THREE.CylinderGeometry(0.04, 0.05, 1, 4)
  stemGeometry.translate(0, 0.5, 0)
  const headGeometry = new THREE.SphereGeometry(0.22, 6, 4)
  const placements = Array.from({ length: FLOWER_COUNT }, (_, index) => {
    const [x, z] = ringPoint(random, ARENA_RADIUS + 0.8, ARENA_RADIUS + 6, random() * Math.PI * 2)
    return { x, z, height: 0.6 + random() * 0.8, phase: index * 0.7 }
  })
  const stems = new THREE.InstancedMesh(stemGeometry, soft(THREE, '#5fd08f'), FLOWER_COUNT)
  const heads = new THREE.InstancedMesh(headGeometry, soft(THREE, '#ffffff', '#ffffff', 0.6), FLOWER_COUNT)
  const color = new THREE.Color()
  const headColors = ['#ffd34d', '#ff8fb3', '#b79cff', '#8ff0ff']
  placements.forEach((_, index) => heads.setColorAt(index, color.set(headColors[index % headColors.length])))
  const dummy = new THREE.Object3D()
  const group = new THREE.Group()
  group.add(stems, heads)
  group.userData.animate = (seconds) => {
    placements.forEach(({ x, z, height, phase }, index) => {
      const sway = Math.sin(seconds * 1.6 + phase) * 0.18
      dummy.position.set(x, 0, z)
      dummy.rotation.set(sway, 0, sway * 0.6)
      dummy.scale.set(1, height, 1)
      dummy.updateMatrix()
      stems.setMatrixAt(index, dummy.matrix)
      dummy.position.set(x + Math.sin(sway * 0.6) * -height, Math.cos(sway) * height, z + Math.sin(sway) * height)
      dummy.scale.setScalar(1)
      dummy.updateMatrix()
      heads.setMatrixAt(index, dummy.matrix)
    })
    stems.instanceMatrix.needsUpdate = true
    heads.instanceMatrix.needsUpdate = true
  }
  return group
}

const buildIslands = (THREE) => {
  const group = new THREE.Group()
  const rockGeometry = new THREE.ConeGeometry(1, 1.6, 7)
  rockGeometry.rotateX(Math.PI)
  const topGeometry = new THREE.CylinderGeometry(1, 1, 0.3, 7)
  const rock = soft(THREE, '#7a5a8c', '#3a2050', 0.3)
  const grass = soft(THREE, '#8ff0c0', '#3fbf80', 0.35)
  const islands = Array.from({ length: ISLAND_COUNT }, (_, index) => {
    const angle = (index / ISLAND_COUNT) * Math.PI * 2 + 0.4
    const island = new THREE.Group()
    const base = new THREE.Mesh(rockGeometry, rock)
    base.position.y = -0.9
    island.add(base, new THREE.Mesh(topGeometry, grass))
    const size = 3 + (index % 3) * 1.5
    island.scale.setScalar(size)
    island.position.set(Math.cos(angle) * 70, 12 + (index % 3) * 5, Math.sin(angle) * 70)
    return { island, phase: index * 1.3, baseY: island.position.y }
  })
  islands.forEach(({ island }) => group.add(island))
  group.userData.animate = (seconds) =>
    islands.forEach(({ island, phase, baseY }) => (island.position.y = baseY + Math.sin(seconds * 0.4 + phase) * 0.8))
  return group
}

const buildStars = (THREE) => {
  const random = seeded(99)
  const count = 220
  const stars = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.35, 4, 3),
    new THREE.MeshBasicMaterial({ color: '#fff6c0', fog: false }),
    count
  )
  const dummy = new THREE.Object3D()
  Array.from({ length: count }).forEach((_, index) => {
    const angle = random() * Math.PI * 2
    const lift = 0.15 + random() * 0.8
    dummy.position.set(Math.cos(angle) * 140 * Math.cos(lift), 140 * Math.sin(lift), Math.sin(angle) * 140 * Math.cos(lift))
    dummy.scale.setScalar(0.6 + random() * 0.9)
    dummy.updateMatrix()
    stars.setMatrixAt(index, dummy.matrix)
  })
  stars.frustumCulled = false
  return stars
}

const buildFireflies = (THREE) => {
  const random = seeded(5)
  const geometry = new THREE.SphereGeometry(0.12, 6, 4)
  const material = new THREE.MeshBasicMaterial({ color: '#fff08a' })
  const flies = new THREE.InstancedMesh(geometry, material, FIREFLY_COUNT)
  const seeds = Array.from({ length: FIREFLY_COUNT }, () => ({
    angle: random() * Math.PI * 2,
    radius: 6 + random() * 34,
    height: 1 + random() * 4,
    speed: 0.05 + random() * 0.1,
    phase: random() * Math.PI * 2,
  }))
  const dummy = new THREE.Object3D()
  flies.frustumCulled = false
  flies.userData.animate = (seconds) => {
    seeds.forEach(({ angle, radius, height, speed, phase }, index) => {
      const a = angle + seconds * speed
      dummy.position.set(
        Math.cos(a) * radius + Math.sin(seconds + phase) * 0.8,
        height + Math.sin(seconds * 1.3 + phase) * 0.6,
        Math.sin(a) * radius
      )
      dummy.scale.setScalar(0.7 + Math.sin(seconds * 3 + phase) * 0.35)
      dummy.updateMatrix()
      flies.setMatrixAt(index, dummy.matrix)
    })
    flies.instanceMatrix.needsUpdate = true
  }
  return flies
}

const buildChick = (THREE, x, z, phase) => {
  const chick = new THREE.Group()
  const body = new THREE.Group()
  const fluff = soft(THREE, '#ffe066', '#ffc000', 0.5)
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), fluff)
  ball.position.y = 0.45
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), fluff)
  head.position.set(0, 0.95, -0.15)
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 6), soft(THREE, '#ff9a3c', '#ff7a00', 0.6))
  beak.position.set(0, 0.92, -0.48)
  beak.rotation.x = -Math.PI / 2
  body.add(ball, head, beak)
  chick.add(body)
  chick.position.set(x, 0, z)
  chick.lookAt(0, 0, 0)
  chick.rotateY(Math.PI)
  chick.userData.animate = (seconds) => {
    const t = (seconds * 1.4 + phase) % 2
    body.position.y = t < 1 ? Math.sin(t * Math.PI) * 0.6 : 0
  }
  return chick
}

export const buildScenery = (THREE) => {
  const scenery = new THREE.Group()
  const rocket = buildRocket(THREE)
  rocket.position.set(-14, 0, -40)
  const pond = buildPond(THREE)
  pond.position.set(16, 0, -37)
  const giantTree = buildGiantTree(THREE)
  giantTree.position.set(2, 0, -48)
  const animated = [
    rocket,
    pond,
    giantTree,
    buildFlowers(THREE),
    buildIslands(THREE),
    buildFireflies(THREE),
    buildChick(THREE, -5, -33, 0),
    buildChick(THREE, 6, -32.5, 0.9),
  ]
  scenery.add(buildGround(THREE), buildMushrooms(THREE), buildBushes(THREE), buildStars(THREE), ...animated)
  scenery.userData.animate = (seconds) => animated.forEach((item) => item.userData.animate(seconds))
  return scenery
}
