const colors = {
  ground: '#3e6b34',
  gold: '#ffd23f',
  barn: '#c0392b',
  cucumber: '#3f9d3a',
  crystal: '#ffb347',
  skyTop: '#2a2350',
  skyMiddle: '#8a6fb8',
  skyHorizon: '#ffb98a',
}

const makeMaterial = (THREE, color, emissive = '#000000', intensity = 0.25, options = {}) =>
  new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: intensity, roughness: 0.85, flatShading: true, ...options })

const makeRandom = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 4294967296
}

const makeHalo = (THREE, color, opacity) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })

const addSky = (THREE, group) => {
  const geometry = new THREE.SphereGeometry(700, 32, 20)
  const positions = geometry.getAttribute('position')
  const vertexColors = []
  const top = new THREE.Color(colors.skyTop)
  const middle = new THREE.Color(colors.skyMiddle)
  const horizon = new THREE.Color(colors.skyHorizon)
  const color = new THREE.Color()
  for (let index = 0; index < positions.count; index += 1) {
    const height = positions.getY(index) / 700
    if (height > 0.08) color.copy(middle).lerp(top, Math.min(1, (height - 0.08) / 0.6))
    else color.copy(horizon).lerp(middle, Math.max(0, Math.min(1, (height + 0.05) / 0.13)))
    vertexColors.push(color.r, color.g, color.b)
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(vertexColors, 3))
  group.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })))
  const sun = new THREE.Mesh(new THREE.CircleGeometry(26, 48), new THREE.MeshBasicMaterial({ color: '#ffcf7a', fog: false }))
  sun.position.set(-60, 40, -320)
  sun.lookAt(0, 0, 0)
  const sunHalo = new THREE.Mesh(new THREE.CircleGeometry(48, 48), makeHalo(THREE, '#ffa86b', 0.25))
  sunHalo.material.fog = false
  sunHalo.position.set(-60, 40, -322)
  sunHalo.lookAt(0, 0, 0)
  group.add(sun, sunHalo)
}

const addHills = (THREE, group) => {
  const geometry = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2)
  const materials = ['#35602e', '#4a7a3a', '#5b5a8a'].map((tone) => makeMaterial(THREE, tone, '#2a2350', 0.15))
  const random = makeRandom(19427)
  for (let index = 0; index < 40; index += 1) {
    const angle = (index / 40) * Math.PI * 2 + random() * 0.1
    const radius = 172 + random() * 30
    const hill = new THREE.Mesh(geometry, materials[index % 3])
    hill.position.set(Math.cos(angle) * radius, -1, Math.sin(angle) * radius)
    hill.scale.set(28 + random() * 22, 12 + random() * 20, 28 + random() * 22)
    group.add(hill)
  }
}

const addFloatingIslands = (THREE, group) => {
  const rockMaterial = makeMaterial(THREE, '#7a5a6c', '#3a2450', 0.2)
  const grassMaterial = makeMaterial(THREE, '#5c8f45', '#2e4a20', 0.2)
  const rockGeometry = new THREE.ConeGeometry(1, 1.6, 7, 1)
  const topGeometry = new THREE.CylinderGeometry(1.05, 1.05, 0.35, 7)
  const placements = [[-110, 52, -170, 14], [95, 64, -180, 11], [150, 46, -60, 9], [-160, 58, 30, 10]]
  return placements.map(([x, y, z, scale], index) => {
    const island = new THREE.Group()
    const rock = new THREE.Mesh(rockGeometry, rockMaterial)
    rock.rotation.x = Math.PI
    rock.position.y = -0.8
    const top = new THREE.Mesh(topGeometry, grassMaterial)
    island.add(rock, top)
    island.position.set(x, y, z)
    island.scale.setScalar(scale)
    group.add(island)
    return { island, baseY: y, phase: index * 1.7 }
  })
}

const addClouds = (THREE, group) => {
  const geometry = new THREE.IcosahedronGeometry(1, 0)
  const material = new THREE.MeshBasicMaterial({ color: '#f6c6c8', transparent: true, opacity: 0.85, fog: false })
  const random = makeRandom(5521)
  return Array.from({ length: 9 }, (_, index) => {
    const cloud = new THREE.Group()
    for (let puff = 0; puff < 4; puff += 1) {
      const mesh = new THREE.Mesh(geometry, material)
      mesh.position.set((puff - 1.5) * 5, random() * 2, random() * 3)
      mesh.scale.set(6 + random() * 3, 3 + random() * 2, 4)
      cloud.add(mesh)
    }
    const angle = (index / 9) * Math.PI * 2
    const radius = 200 + random() * 60
    cloud.position.set(Math.cos(angle) * radius, 70 + random() * 30, Math.sin(angle) * radius)
    group.add(cloud)
    return { cloud, angle, radius, speed: 0.004 + random() * 0.004 }
  })
}

const addBarn = (THREE, group) => {
  const barn = new THREE.Group()
  barn.position.set(0, 0, -78)
  const red = makeMaterial(THREE, colors.barn, '#5a1410', 0.3)
  const trim = makeMaterial(THREE, '#f4e3c8', '#3a2a20', 0.15)
  const roofMaterial = makeMaterial(THREE, '#6b2a3a', '#2a1020', 0.2)
  const body = new THREE.Mesh(new THREE.BoxGeometry(22, 13, 16), red)
  body.position.y = 6.5
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(12.5, 12.5, 17, 4, 1), roofMaterial)
  roof.rotation.set(Math.PI / 2, 0, Math.PI / 4)
  roof.scale.set(1, 1, 0.55)
  roof.position.y = 13
  const door = new THREE.Mesh(new THREE.BoxGeometry(8, 9, 0.4), makeMaterial(THREE, '#8e2a20', '#3a0c08', 0.2))
  door.position.set(0, 4.5, 8.1)
  const crossA = new THREE.Mesh(new THREE.BoxGeometry(0.6, 11.5, 0.3), trim)
  crossA.position.set(0, 4.5, 8.4)
  crossA.rotation.z = 0.72
  const crossB = crossA.clone()
  crossB.rotation.z = -0.72
  const loft = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 0.4), makeMaterial(THREE, colors.gold, colors.gold, 0.9))
  loft.position.set(0, 14, 8.2)
  const loftHalo = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), makeHalo(THREE, colors.gold, 0.22))
  loftHalo.position.set(0, 14, 8.6)
  const silo = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 20, 10), makeMaterial(THREE, '#b9a48a', '#3a2a20', 0.15))
  silo.position.set(15, 10, -2)
  const siloCap = new THREE.Mesh(new THREE.SphereGeometry(3.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), roofMaterial)
  siloCap.position.set(15, 20, -2)
  barn.add(body, roof, door, crossA, crossB, loft, loftHalo, silo, siloCap)
  group.add(barn)
  return { loftHalo, colliders: [{ x: 0, z: -78, radius: 13 }, { x: 15, z: -80, radius: 4.2 }] }
}

const addWindmill = (THREE, group) => {
  const windmill = new THREE.Group()
  windmill.position.set(48, 0, -58)
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 4, 18, 8), makeMaterial(THREE, '#e8cfa8', '#4a3020', 0.15))
  tower.position.y = 9
  const cap = new THREE.Mesh(new THREE.ConeGeometry(3.4, 4, 8), makeMaterial(THREE, colors.barn, '#4a1010', 0.25))
  cap.position.y = 20
  const rotor = new THREE.Group()
  rotor.position.set(0, 17, 3)
  rotor.rotation.y = -0.6
  const bladeMaterial = makeMaterial(THREE, '#f2dcb4', colors.gold, 0.2)
  const bladeGeometry = new THREE.BoxGeometry(1.8, 10, 0.25)
  for (let index = 0; index < 4; index += 1) {
    const arm = new THREE.Group()
    arm.rotation.z = (index * Math.PI) / 2
    const blade = new THREE.Mesh(bladeGeometry, bladeMaterial)
    blade.position.y = 5.5
    arm.add(blade)
    rotor.add(arm)
  }
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), makeMaterial(THREE, colors.gold, colors.gold, 0.8))
  rotor.add(hub)
  windmill.add(tower, cap, rotor)
  group.add(windmill)
  return { blades: rotor.children, rotor, collider: { x: 48, z: -58, radius: 4.5 } }
}

const addCucumberPatch = (THREE, group) => {
  const patch = new THREE.Group()
  patch.position.set(-55, 0, -48)
  const frameMaterial = makeMaterial(THREE, '#e9d9b0', colors.gold, 0.2)
  const glassMaterial = new THREE.MeshStandardMaterial({ color: '#bfe8c8', emissive: '#6fbf7a', emissiveIntensity: 0.25, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide })
  const house = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 18, 10, 1, true, 0, Math.PI), glassMaterial)
  house.rotation.set(0, 0, Math.PI / 2)
  house.rotation.order = 'ZYX'
  house.position.set(0, 0, -6)
  const arch = new THREE.TorusGeometry(7, 0.25, 4, 16, Math.PI)
  for (let index = -1; index <= 1; index += 1) {
    const ring = new THREE.Mesh(arch, frameMaterial)
    ring.position.set(index * 9, 0, -6)
    ring.rotation.y = Math.PI / 2
    patch.add(ring)
  }
  const cucumberMaterial = makeMaterial(THREE, colors.cucumber, '#1d4a1a', 0.3)
  const leafMaterial = makeMaterial(THREE, '#5fae4a', '#1d4a1a', 0.2)
  const cucumberGeometry = new THREE.CapsuleGeometry(1.2, 6, 4, 8)
  const leafGeometry = new THREE.ConeGeometry(2.2, 0.6, 5)
  const random = makeRandom(8813)
  const colliders = [{ x: -55, z: -54, radius: 9.5 }]
  const placements = [[-6, 6], [-2, 9], [3, 7], [7, 10], [0, 13], [-8, 12]]
  placements.forEach(([x, z]) => {
    const cucumber = new THREE.Mesh(cucumberGeometry, cucumberMaterial)
    cucumber.position.set(x, 2.4, z)
    cucumber.rotation.set(1.2 + random() * 0.3, random() * Math.PI, 0.3)
    const leaf = new THREE.Mesh(leafGeometry, leafMaterial)
    leaf.position.set(x + 1.5, 0.3, z - 1)
    patch.add(cucumber, leaf)
    colliders.push({ x: -55 + x, z: -48 + z, radius: 2.4 })
  })
  const giant = new THREE.Mesh(new THREE.CapsuleGeometry(2.4, 12, 4, 10), cucumberMaterial)
  giant.position.set(0, 4, -6)
  giant.rotation.z = Math.PI / 2
  patch.add(house, giant)
  group.add(patch)
  return colliders
}

const addHayStack = (THREE, group) => {
  const stack = new THREE.Group()
  stack.position.set(42, 0, 28)
  const hayMaterial = makeMaterial(THREE, '#e0b44c', colors.gold, 0.25)
  const bale = new THREE.CylinderGeometry(2.2, 2.2, 3.6, 10)
  const placements = [[-4.6, 2.2, 0], [0, 2.2, 0], [4.6, 2.2, 0], [-2.3, 6.4, 0], [2.3, 6.4, 0], [0, 10.6, 0], [-1, 2.2, 6]]
  placements.forEach(([x, y, z]) => {
    const mesh = new THREE.Mesh(bale, hayMaterial)
    mesh.position.set(x, y, z)
    mesh.rotation.x = Math.PI / 2
    stack.add(mesh)
  })
  group.add(stack)
  return [{ x: 42, z: 28, radius: 7.5 }, { x: 41, z: 34, radius: 2.6 }]
}

const addPond = (THREE, group) => {
  const pond = new THREE.Group()
  pond.position.set(-48, 0, 30)
  const water = new THREE.Mesh(new THREE.CircleGeometry(13, 40), new THREE.MeshBasicMaterial({ color: '#6fa8d8', transparent: true, opacity: 0.85 }))
  water.rotation.x = -Math.PI / 2
  water.position.y = 0.08
  const glow = new THREE.Mesh(new THREE.CircleGeometry(16, 40), makeHalo(THREE, '#9fd8ff', 0.18))
  glow.rotation.x = -Math.PI / 2
  glow.position.y = 0.12
  const stoneMaterial = makeMaterial(THREE, '#8a7f9a', '#2a2350', 0.15)
  const stoneGeometry = new THREE.DodecahedronGeometry(1, 0)
  for (let index = 0; index < 14; index += 1) {
    const angle = (index / 14) * Math.PI * 2
    const stone = new THREE.Mesh(stoneGeometry, stoneMaterial)
    stone.position.set(Math.cos(angle) * 13.5, 0.3, Math.sin(angle) * 13.5)
    stone.scale.set(1.2, 0.6, 1)
    pond.add(stone)
  }
  const padMaterial = makeMaterial(THREE, '#4e9a40', '#1d4a1a', 0.2)
  const padGeometry = new THREE.CircleGeometry(1.3, 8)
  ;[[4, 3], [-5, -2], [1, -6]].forEach(([x, z]) => {
    const pad = new THREE.Mesh(padGeometry, padMaterial)
    pad.rotation.x = -Math.PI / 2
    pad.position.set(x, 0.15, z)
    pond.add(pad)
  })
  const rippleGeometry = new THREE.RingGeometry(0.9, 1, 32)
  const ripples = [0, 1, 2].map((index) => {
    const material = makeHalo(THREE, '#e6f4ff', 0.4)
    const ring = new THREE.Mesh(rippleGeometry, material)
    ring.rotation.x = -Math.PI / 2
    ring.position.y = 0.18
    pond.add(ring)
    return { ring, material, phase: index / 3 }
  })
  pond.add(water, glow)
  group.add(pond)
  return { ripples, glow }
}

const addKoboldCave = (THREE, group) => {
  const cave = new THREE.Group()
  cave.position.set(78, 0, -12)
  const rockMaterial = makeMaterial(THREE, '#6e5a7e', '#2a2350', 0.2)
  const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(11, 0), rockMaterial)
  mound.scale.set(1.2, 0.75, 1)
  mound.position.y = 3
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(4, 12, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#2a1a30' }))
  mouth.position.set(-11.5, 0.1, 0)
  mouth.rotation.y = -Math.PI / 2
  const crystalMaterial = makeMaterial(THREE, colors.crystal, colors.crystal, 1.2)
  const crystalGeometry = new THREE.OctahedronGeometry(1, 0)
  const haloMaterial = makeHalo(THREE, colors.crystal, 0.22)
  const haloGeometry = new THREE.CircleGeometry(3, 16)
  ;[[-10, 2, 6, 2.2], [-9, 1.5, -6, 1.8], [-4, 9, 2, 1.6], [2, 8, -4, 2], [-12, 1, 3, 1.2]].forEach(([x, y, z, scale]) => {
    const crystal = new THREE.Mesh(crystalGeometry, crystalMaterial)
    crystal.position.set(x, y, z)
    crystal.scale.set(scale * 0.6, scale * 1.6, scale * 0.6)
    crystal.rotation.z = 0.25
    const halo = new THREE.Mesh(haloGeometry, haloMaterial)
    halo.position.set(x - 0.8, y, z)
    halo.rotation.y = -Math.PI / 2
    cave.add(crystal, halo)
  })
  cave.add(mound, mouth)
  group.add(cave)
  return { crystalMaterial, haloMaterial, collider: { x: 78, z: -12, radius: 12 } }
}

const addFoliage = (THREE, group) => {
  const clusters = [
    [-20, -22, 6], [21, -24, 6], [-26, 4, 5], [27, 6, 5], [-18, 22, 5], [19, 24, 5],
    [-35, -70, 7], [32, -82, 6], [-80, -20, 7], [100, -40, 7], [-90, 70, 8], [70, 75, 8],
    [0, 60, 7], [-30, 95, 7], [110, 40, 6], [-115, -60, 7], [20, -115, 8], [-60, -105, 7],
  ]
  const random = makeRandom(22109)
  const grassPerCluster = 26
  const grassCount = clusters.length * grassPerCluster
  const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(0.16, 1.1, 3), makeMaterial(THREE, '#6fbf4a', '#2e5a20', 0.25), grassCount)
  const flowerCount = clusters.length * 8
  const flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.28, 0), makeMaterial(THREE, '#ff8fb1', '#ff6f91', 0.5), flowerCount)
  const goldFlowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.26, 0), makeMaterial(THREE, colors.gold, colors.gold, 0.6), flowerCount)
  const bushCount = clusters.length * 3
  const bushes = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), makeMaterial(THREE, '#2f5a2c', '#1d3a1a', 0.2), bushCount)
  const grassBase = new Float32Array(grassCount * 4)
  const transform = new THREE.Object3D()
  const place = (mesh, index, x, y, z, scaleX, scaleY, scaleZ) => {
    transform.position.set(x, y, z)
    transform.rotation.set(0, random() * Math.PI, 0)
    transform.scale.set(scaleX, scaleY, scaleZ)
    transform.updateMatrix()
    mesh.setMatrixAt(index, transform.matrix)
  }
  clusters.forEach(([cx, cz, spread], clusterIndex) => {
    for (let index = 0; index < grassPerCluster; index += 1) {
      const grassIndex = clusterIndex * grassPerCluster + index
      const angle = random() * Math.PI * 2
      const radius = Math.sqrt(random()) * spread
      const offset = grassIndex * 4
      grassBase[offset] = cx + Math.cos(angle) * radius
      grassBase[offset + 1] = cz + Math.sin(angle) * radius
      grassBase[offset + 2] = 0.7 + random() * 0.8
      grassBase[offset + 3] = random() * Math.PI * 2
    }
    for (let index = 0; index < 8; index += 1) {
      const flowerIndex = clusterIndex * 8 + index
      const angle = random() * Math.PI * 2
      const radius = Math.sqrt(random()) * spread
      place(index % 2 ? flowers : goldFlowers, flowerIndex, cx + Math.cos(angle) * radius, 0.55, cz + Math.sin(angle) * radius, 1, 1, 1)
      place(index % 2 ? goldFlowers : flowers, flowerIndex, cx + Math.cos(angle + 2) * radius * 0.7, 0.5, cz + Math.sin(angle + 2) * radius * 0.7, 0.9, 0.9, 0.9)
    }
    for (let index = 0; index < 3; index += 1) {
      const angle = random() * Math.PI * 2
      const radius = spread * (0.5 + random() * 0.5)
      const scale = 1.2 + random() * 1.1
      place(bushes, clusterIndex * 3 + index, cx + Math.cos(angle) * radius, scale * 0.55, cz + Math.sin(angle) * radius, scale * 1.2, scale * 0.85, scale)
    }
  })
  flowers.instanceMatrix.needsUpdate = true
  goldFlowers.instanceMatrix.needsUpdate = true
  bushes.instanceMatrix.needsUpdate = true
  group.add(grass, flowers, goldFlowers, bushes)
  return { grass, grassBase, transform }
}

const updateGrass = (foliage, seconds) => {
  const { grass, grassBase, transform } = foliage
  for (let index = 0; index < grass.count; index += 1) {
    const offset = index * 4
    const scale = grassBase[offset + 2]
    const phase = grassBase[offset + 3]
    transform.position.set(grassBase[offset], scale * 0.5, grassBase[offset + 1])
    transform.rotation.set(Math.sin(seconds * 1.3 + phase) * 0.18, phase, Math.cos(seconds * 1.1 + phase) * 0.18)
    transform.scale.set(scale, scale, scale)
    transform.updateMatrix()
    grass.setMatrixAt(index, transform.matrix)
  }
  grass.instanceMatrix.needsUpdate = true
}

const addFireflies = (THREE, group) => {
  const count = 70
  const random = makeRandom(41921)
  const mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: colors.gold }), count)
  const base = new Float32Array(count * 4)
  for (let index = 0; index < count; index += 1) {
    const angle = random() * Math.PI * 2
    const radius = 18 + random() * 100
    base[index * 4] = Math.cos(angle) * radius
    base[index * 4 + 1] = 1 + random() * 5
    base[index * 4 + 2] = Math.sin(angle) * radius
    base[index * 4 + 3] = random() * Math.PI * 2
  }
  group.add(mesh)
  return { mesh, base, transform: new THREE.Object3D() }
}

const updateFireflies = (fireflies, seconds) => {
  const { mesh, base, transform } = fireflies
  for (let index = 0; index < mesh.count; index += 1) {
    const offset = index * 4
    const phase = base[offset + 3]
    transform.position.set(
      base[offset] + Math.sin(seconds * 0.3 + phase) * 2.2,
      base[offset + 1] + Math.sin(seconds * 1.1 + phase) * 0.7,
      base[offset + 2] + Math.cos(seconds * 0.27 + phase) * 2.2
    )
    transform.rotation.set(0, 0, 0)
    transform.scale.setScalar(0.6 + 0.4 * Math.sin(seconds * 2.4 + phase))
    transform.updateMatrix()
    mesh.setMatrixAt(index, transform.matrix)
  }
  mesh.instanceMatrix.needsUpdate = true
}

export const buildWorld = (THREE, worldRadius) => {
  const group = new THREE.Group()
  const ground = new THREE.Mesh(new THREE.CircleGeometry(worldRadius + 80, 96), new THREE.MeshBasicMaterial({ color: colors.ground }))
  ground.rotation.x = -Math.PI / 2
  const meadow = new THREE.Mesh(new THREE.CircleGeometry(12, 40), new THREE.MeshBasicMaterial({ color: '#4c7d3d' }))
  meadow.rotation.x = -Math.PI / 2
  meadow.position.y = 0.02
  const fence = new THREE.Mesh(
    new THREE.TorusGeometry(worldRadius, 0.3, 4, 128),
    new THREE.MeshBasicMaterial({ color: colors.gold, transparent: true, opacity: 0.55 })
  )
  fence.rotation.x = Math.PI / 2
  fence.position.y = 0.6
  group.add(ground, meadow, fence)

  addSky(THREE, group)
  addHills(THREE, group)
  const islands = addFloatingIslands(THREE, group)
  const clouds = addClouds(THREE, group)
  const barn = addBarn(THREE, group)
  const windmill = addWindmill(THREE, group)
  const cucumberColliders = addCucumberPatch(THREE, group)
  const hayColliders = addHayStack(THREE, group)
  const pond = addPond(THREE, group)
  const cave = addKoboldCave(THREE, group)
  const foliage = addFoliage(THREE, group)
  const fireflies = addFireflies(THREE, group)

  const colliders = [
    ...barn.colliders,
    windmill.collider,
    ...cucumberColliders,
    ...hayColliders,
    cave.collider,
  ].filter((collider) => Math.hypot(collider.x, collider.z) - collider.radius >= 14)

  return {
    group,
    colliders: Object.freeze(colliders.map((collider) => Object.freeze({ ...collider }))),
    animate(seconds) {
      const pulse = 0.5 + 0.5 * Math.sin(seconds * 1.6)
      windmill.rotor.rotation.z = seconds * 0.9
      barn.loftHalo.material.opacity = 0.16 + pulse * 0.12
      cave.crystalMaterial.emissiveIntensity = 0.9 + pulse * 0.8
      cave.haloMaterial.opacity = 0.14 + pulse * 0.16
      pond.glow.material.opacity = 0.14 + 0.08 * Math.sin(seconds * 0.9)
      for (let index = 0; index < pond.ripples.length; index += 1) {
        const ripple = pond.ripples[index]
        const wave = (seconds * 0.25 + ripple.phase) % 1
        ripple.ring.scale.setScalar(1 + wave * 10)
        ripple.material.opacity = (1 - wave) * 0.4
      }
      for (let index = 0; index < islands.length; index += 1) {
        const item = islands[index]
        item.island.position.y = item.baseY + Math.sin(seconds * 0.4 + item.phase) * 2
        item.island.rotation.y = seconds * 0.03 + item.phase
      }
      for (let index = 0; index < clouds.length; index += 1) {
        const item = clouds[index]
        const angle = item.angle + seconds * item.speed
        item.cloud.position.x = Math.cos(angle) * item.radius
        item.cloud.position.z = Math.sin(angle) * item.radius
      }
      updateGrass(foliage, seconds)
      updateFireflies(fireflies, seconds)
    },
  }
}
