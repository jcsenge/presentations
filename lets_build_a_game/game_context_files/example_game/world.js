const colors = {
  ground: '#100a2b',
  grid: '#2a1670',
  cyan: '#00f0ff',
  purple: '#c026ff',
  pink: '#ff5ec8',
  deepPurple: '#170b36',
}

const makeMaterial = (THREE, color, emissive, intensity = 0.5, options = {}) =>
  new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: intensity, roughness: 0.82, ...options })

const makeGrid = (THREE, radius) => {
  const positions = []
  for (let coordinate = -radius; coordinate <= radius; coordinate += 10) {
    const extent = Math.sqrt(Math.max(0, radius * radius - coordinate * coordinate))
    positions.push(coordinate, 0.015, -extent, coordinate, 0.015, extent)
    positions.push(-extent, 0.015, coordinate, extent, 0.015, coordinate)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  return new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: colors.grid, transparent: true, opacity: 0.55 }))
}

const makeRandom = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 4294967296
}

const addScenery = (THREE, group, worldRadius) => {
  const random = makeRandom(7819301)
  const treeCount = 130
  const crystalCount = 70
  const rockCount = 55
  const trunkGeometry = new THREE.CylinderGeometry(0.16, 0.24, 1.4, 5, 1)
  const treeGeometry = new THREE.ConeGeometry(1, 1.8, 5, 1)
  const crystalGeometry = new THREE.OctahedronGeometry(1, 0)
  const rockGeometry = new THREE.DodecahedronGeometry(1, 0)
  const trunkMaterial = makeMaterial(THREE, '#241329', '#5b1b43', 0.45)
  const treeMaterial = makeMaterial(THREE, '#07303a', colors.cyan, 1.15)
  const crystalMaterial = makeMaterial(THREE, '#291044', colors.purple, 1.35)
  const rockMaterial = makeMaterial(THREE, '#241d43', '#542c84', 0.55)
  const trunks = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, treeCount)
  const trees = [0, 1, 2].map(() => new THREE.InstancedMesh(treeGeometry, treeMaterial, treeCount))
  const crystals = new THREE.InstancedMesh(crystalGeometry, crystalMaterial, crystalCount)
  const rocks = new THREE.InstancedMesh(rockGeometry, rockMaterial, rockCount)
  const transform = new THREE.Object3D()
  const colliders = []
  const setInstance = (mesh, index, x, z, scale, y, rotation) => {
    transform.position.set(x, y, z)
    transform.rotation.set(0, rotation, 0)
    transform.scale.set(scale, scale, scale)
    transform.updateMatrix()
    mesh.setMatrixAt(index, transform.matrix)
  }

  for (let index = 0; index < treeCount + crystalCount; index += 1) {
    const angle = random() * Math.PI * 2
    const radius = 14 + Math.sqrt(random()) * (worldRadius - 24)
    const x = Math.cos(angle) * radius
    const z = Math.sin(angle) * radius
    const rotation = random() * Math.PI * 2
    if (index < treeCount) {
      const scale = 0.7 + random() * 0.8
      setInstance(trunks, index, x, z, scale, 0.7 * scale, rotation)
      trees.forEach((tier, tierIndex) => {
        setInstance(tier, index, x, z, scale, (1.35 + tierIndex * 0.85) * scale, rotation)
      })
      colliders.push({ x, z, radius: 0.9 * scale })
    } else {
      const crystalIndex = index - treeCount
      const scale = 0.9 + random() * 1.8
      setInstance(crystals, crystalIndex, x, z, scale, scale, rotation)
      colliders.push({ x, z, radius: 0.8 * scale })
    }
  }

  for (let index = 0; index < rockCount; index += 1) {
    const angle = random() * Math.PI * 2
    const radius = 14 + Math.sqrt(random()) * (worldRadius - 24)
    const x = Math.cos(angle) * radius
    const z = Math.sin(angle) * radius
    const scale = 0.8 + random() * 1.7
    setInstance(rocks, index, x, z, scale, scale * 0.58, random() * Math.PI)
    transform.scale.set(scale * 1.2, scale * 0.72, scale)
    transform.updateMatrix()
    rocks.setMatrixAt(index, transform.matrix)
    colliders.push({ x, z, radius: scale })
  }

  trunks.instanceMatrix.needsUpdate = true
  trees.forEach((tier) => {
    tier.instanceMatrix.needsUpdate = true
  })
  crystals.instanceMatrix.needsUpdate = true
  rocks.instanceMatrix.needsUpdate = true
  group.add(trunks, ...trees, crystals, rocks)
  return { crystalMaterial, colliders }
}

const addSky = (THREE, group) => {
  const geometry = new THREE.SphereGeometry(700, 32, 20)
  const positions = geometry.getAttribute('position')
  const vertexColors = []
  const top = new THREE.Color('#14082f')
  const middle = new THREE.Color('#59236e')
  const horizon = new THREE.Color('#e85c83')
  for (let index = 0; index < positions.count; index += 1) {
    const height = positions.getY(index) / 700
    const color = height > 0.05
      ? middle.clone().lerp(top, Math.min(1, (height - 0.05) / 0.75))
      : horizon.clone().lerp(middle, Math.max(0, (height + 0.2) / 0.25))
    vertexColors.push(color.r, color.g, color.b)
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(vertexColors, 3))
  const sky = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }))
  group.add(sky)
}

const addSun = (THREE, group) => {
  const sun = new THREE.Group()
  sun.position.set(0, 62, -315)
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(30, 64),
    new THREE.MeshBasicMaterial({ color: '#ff8c7a' })
  )
  sun.add(disc)
  for (let index = 0; index < 8; index += 1) {
    const gap = new THREE.Mesh(
      new THREE.PlaneGeometry(66, 0.8 + index * 0.12),
      new THREE.MeshBasicMaterial({ color: '#57235f' })
    )
    gap.position.z = 0.03
    gap.position.y = -7 - index * 3.2
    sun.add(gap)
  }
  group.add(sun)
}

const addAurora = (THREE, group) => {
  const ribbons = new THREE.Group()
  const material = new THREE.MeshBasicMaterial({ color: colors.purple, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false })
  for (let ribbonIndex = 0; ribbonIndex < 3; ribbonIndex += 1) {
    const positions = []
    const indices = []
    const segments = 48
    for (let index = 0; index <= segments; index += 1) {
      const x = -worldSpan + (index / segments) * worldSpan * 2
      const y = 34 + ribbonIndex * 7 + Math.sin(index * 0.24 + ribbonIndex) * 5
      positions.push(x, y, -250 - ribbonIndex * 8, x, y + 5, -250 - ribbonIndex * 8)
      if (index < segments) {
        const start = index * 2
        indices.push(start, start + 1, start + 2, start + 1, start + 3, start + 2)
      }
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geometry.setIndex(indices)
    ribbons.add(new THREE.Mesh(geometry, material))
  }
  group.add(ribbons)
  return ribbons
}

const worldSpan = 260

const addMountains = (THREE, group, worldRadius) => {
  const geometry = new THREE.ConeGeometry(1, 1, 6, 1)
  const material = makeMaterial(THREE, '#170d35', '#321052', 0.35)
  const mountains = new THREE.Group()
  const random = makeRandom(19427)
  for (let index = 0; index < 64; index += 1) {
    const angle = (index / 64) * Math.PI * 2
    const radius = worldRadius + 38 + random() * 9
    const height = 10 + random() * 22
    const mountain = new THREE.Mesh(geometry, material)
    mountain.position.set(Math.cos(angle) * radius, height / 2 - 1, Math.sin(angle) * radius)
    mountain.scale.set(12 + random() * 14, height, 12 + random() * 14)
    mountain.rotation.y = random() * Math.PI
    mountains.add(mountain)
  }
  group.add(mountains)
}

const addPyramid = (THREE, group) => {
  const landmark = new THREE.Group()
  landmark.position.set(0, 0, -90)
  const material = makeMaterial(THREE, '#261041', colors.purple, 0.65)
  const pyramid = new THREE.Mesh(new THREE.ConeGeometry(17, 29, 4, 1), material)
  pyramid.rotation.y = Math.PI / 4
  pyramid.position.y = 14.5
  const outline = new THREE.LineSegments(
    new THREE.EdgesGeometry(pyramid.geometry),
    new THREE.LineBasicMaterial({ color: colors.pink })
  )
  outline.rotation.y = pyramid.rotation.y
  outline.position.y = pyramid.position.y
  const base = new THREE.Mesh(new THREE.TorusGeometry(20, 0.35, 6, 48), new THREE.MeshBasicMaterial({ color: colors.pink }))
  base.rotation.x = Math.PI / 2
  base.position.y = 0.3
  landmark.add(pyramid, outline, base)
  group.add(landmark)
  return landmark
}

const addPillarRing = (THREE, group) => {
  const landmark = new THREE.Group()
  landmark.position.set(90, 0, 20)
  const pillarMaterial = makeMaterial(THREE, '#123044', colors.cyan, 1.15)
  const pillarGeometry = new THREE.BoxGeometry(2.2, 10, 2.2)
  const colliders = []
  for (let index = 0; index < 12; index += 1) {
    const angle = (index / 12) * Math.PI * 2
    const x = Math.cos(angle) * 18
    const z = Math.sin(angle) * 18
    const pillar = new THREE.Mesh(pillarGeometry, pillarMaterial)
    pillar.position.set(x, 5, z)
    pillar.rotation.y = -angle
    landmark.add(pillar)
    colliders.push({ x: 90 + x, z: 20 + z, radius: 1.6 })
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(18, 0.3, 6, 64), new THREE.MeshBasicMaterial({ color: colors.cyan }))
  ring.rotation.x = Math.PI / 2
  ring.position.y = 0.4
  landmark.add(ring)
  group.add(landmark)
  return { landmark, colliders }
}

const addCrystalField = (THREE, group) => {
  const landmark = new THREE.Group()
  landmark.position.set(-80, 0, 40)
  const crystalMaterial = makeMaterial(THREE, '#291044', colors.purple, 1.4)
  const edgeMaterial = new THREE.MeshBasicMaterial({ color: colors.pink, wireframe: true })
  const geometry = new THREE.OctahedronGeometry(1, 0)
  const random = makeRandom(6521)
  const colliders = []
  for (let index = 0; index < 28; index += 1) {
    const angle = random() * Math.PI * 2
    const radius = 4 + random() * 15
    const scale = 1.2 + random() * 4.2
    const crystal = new THREE.Group()
    const body = new THREE.Mesh(geometry, crystalMaterial)
    body.scale.set(scale * 0.72, scale, scale * 0.72)
    const edges = new THREE.Mesh(geometry, edgeMaterial)
    edges.scale.set(scale * 0.74, scale * 1.02, scale * 0.74)
    const x = Math.cos(angle) * radius
    const z = Math.sin(angle) * radius
    crystal.position.set(x, scale, z)
    crystal.rotation.y = random() * Math.PI
    crystal.add(body, edges)
    landmark.add(crystal)
    colliders.push({ x: -80 + x, z: 40 + z, radius: 0.75 * scale })
  }
  group.add(landmark)
  return { landmark, crystalMaterial, colliders }
}

const addTower = (THREE, group) => {
  const landmark = new THREE.Group()
  landmark.position.set(40, 0, 100)
  const towerMaterial = makeMaterial(THREE, '#14233f', colors.cyan, 0.7)
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(3, 5, 32, 6, 1), towerMaterial)
  tower.position.y = 16
  const rotor = new THREE.Group()
  rotor.position.y = 24
  const ring = new THREE.Mesh(new THREE.TorusGeometry(9, 0.42, 8, 48), new THREE.MeshBasicMaterial({ color: colors.pink }))
  ring.rotation.x = Math.PI / 2.6
  rotor.add(ring)
  const crown = new THREE.Mesh(new THREE.OctahedronGeometry(2, 0), makeMaterial(THREE, '#263050', colors.cyan, 1.7))
  crown.position.y = 25
  landmark.add(tower, rotor, crown)
  group.add(landmark)
  return { rotor, collider: { x: 40, z: 100, radius: 5 } }
}

const addLake = (THREE, group) => {
  const landmark = new THREE.Group()
  landmark.position.set(-60, 0, -70)
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(21, 64),
    new THREE.MeshBasicMaterial({ color: '#12305a', transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  )
  water.rotation.x = -Math.PI / 2
  water.position.y = 0.12
  const rim = new THREE.Mesh(new THREE.TorusGeometry(21, 0.55, 8, 64), new THREE.MeshBasicMaterial({ color: colors.cyan }))
  rim.rotation.x = Math.PI / 2
  rim.position.y = 0.5
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(12, 0.16, 6, 64), new THREE.MeshBasicMaterial({ color: colors.pink }))
  innerRing.rotation.x = Math.PI / 2
  innerRing.position.y = 0.25
  const shimmer = [0, 1, 2].map((index) => {
    const material = new THREE.MeshBasicMaterial({ color: index % 2 ? colors.cyan : colors.pink, transparent: true, opacity: 0.48, depthWrite: false })
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4, 0.12, 5, 48), material)
    ring.rotation.x = Math.PI / 2
    ring.position.y = 0.3 + index * 0.015
    landmark.add(ring)
    return { ring, material, phase: index * 2.1 }
  })
  landmark.add(water, rim, innerRing)
  group.add(landmark)
  return { landmark, shimmer }
}

const addStars = (THREE, group) => {
  const random = makeRandom(37019)
  return [0, 1].map((layer) => {
    const positions = []
    for (let index = 0; index < (layer ? 240 : 600); index += 1) {
      const y = random() * 2 - 1
      const angle = random() * Math.PI * 2
      const radius = layer ? 230 : 400
      const horizontalRadius = Math.sqrt(1 - y * y) * radius
      positions.push(Math.cos(angle) * horizontalRadius, y * radius, Math.sin(angle) * horizontalRadius)
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    const material = new THREE.PointsMaterial({ color: layer ? colors.cyan : '#b8b2ff', size: layer ? 2 : 1.5, sizeAttenuation: false, transparent: true, opacity: 0.75 })
    const stars = new THREE.Points(geometry, material)
    group.add(stars)
    return { stars, material, phase: layer * 1.7 }
  })
}

const addShootingStar = (THREE, group) => {
  const material = new THREE.MeshBasicMaterial({ color: '#fff1d5', transparent: true, opacity: 0.9 })
  const streak = new THREE.Mesh(new THREE.BoxGeometry(16, 0.12, 0.12), material)
  streak.visible = false
  group.add(streak)
  return { streak, material }
}

const addFireflies = (THREE, group) => {
  const count = 120
  const random = makeRandom(41921)
  const mesh = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.12, 0),
    new THREE.MeshBasicMaterial({ color: '#8bfff4' }),
    count
  )
  const positions = []
  const phases = []
  for (let index = 0; index < count; index += 1) {
    const angle = random() * Math.PI * 2
    const radius = 18 + random() * 120
    positions.push(Math.cos(angle) * radius, 1 + random() * 15, Math.sin(angle) * radius)
    phases.push(random() * Math.PI * 2)
  }
  group.add(mesh)
  return { mesh, positions, phases, transform: new THREE.Object3D() }
}

const addGroundFlora = (THREE, group, worldRadius) => {
  const count = 420
  const flowerCount = 160
  const random = makeRandom(22109)
  const grass = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.09, 0.7, 3),
    new THREE.MeshBasicMaterial({ color: '#2bd5ad' }),
    count
  )
  const flowers = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.15, 0),
    new THREE.MeshBasicMaterial({ color: colors.pink }),
    flowerCount
  )
  const transform = new THREE.Object3D()
  const setPlant = (mesh, index, scale) => {
    const angle = random() * Math.PI * 2
    const radius = 18 + Math.sqrt(random()) * Math.max(0, worldRadius - 26)
    transform.position.set(Math.cos(angle) * radius, scale * 0.35, Math.sin(angle) * radius)
    transform.rotation.set(0, random() * Math.PI, 0)
    transform.scale.setScalar(scale)
    transform.updateMatrix()
    mesh.setMatrixAt(index, transform.matrix)
  }
  for (let index = 0; index < count; index += 1) setPlant(grass, index, 0.65 + random() * 0.9)
  for (let index = 0; index < flowerCount; index += 1) setPlant(flowers, index, 0.7 + random() * 1.3)
  grass.instanceMatrix.needsUpdate = true
  flowers.instanceMatrix.needsUpdate = true
  group.add(grass, flowers)
}

const updateFireflies = (fireflies, seconds) => {
  const { mesh, positions, phases, transform } = fireflies
  for (let index = 0; index < positions.length / 3; index += 1) {
    const offset = index * 3
    transform.position.set(
      positions[offset] + Math.sin(seconds * 0.24 + phases[index]) * 1.8,
      positions[offset + 1] + Math.sin(seconds * 1.2 + phases[index]) * 0.65,
      positions[offset + 2] + Math.cos(seconds * 0.22 + phases[index]) * 1.8
    )
    transform.rotation.set(0, seconds * 0.3 + phases[index], 0)
    transform.scale.setScalar(0.7 + 0.3 * Math.sin(seconds * 2 + phases[index]))
    transform.updateMatrix()
    mesh.setMatrixAt(index, transform.matrix)
  }
  mesh.instanceMatrix.needsUpdate = true
}

export const buildWorld = (THREE, worldRadius) => {
  const group = new THREE.Group()
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(worldRadius + 60, 128),
    new THREE.MeshBasicMaterial({ color: colors.ground })
  )
  ground.rotation.x = -Math.PI / 2
  group.add(ground, makeGrid(THREE, worldRadius + 60))

  const boundary = new THREE.Mesh(
    new THREE.CylinderGeometry(worldRadius, worldRadius, 4, 128, 1, true),
    new THREE.MeshBasicMaterial({ color: colors.cyan, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false })
  )
  boundary.position.y = 2
  group.add(boundary)

  addMountains(THREE, group, worldRadius)
  addSky(THREE, group)
  addSun(THREE, group)
  const aurora = addAurora(THREE, group)
  addGroundFlora(THREE, group, worldRadius)
  const { crystalMaterial: scatteredCrystalMaterial, colliders } = addScenery(THREE, group, worldRadius)
  const pyramid = addPyramid(THREE, group)
  colliders.push({ x: 0, z: -90, radius: 15 })
  const { landmark: pillars, colliders: pillarColliders } = addPillarRing(THREE, group)
  colliders.push(...pillarColliders)
  const { landmark: crystalField, crystalMaterial: landmarkCrystalMaterial, colliders: crystalFieldColliders } = addCrystalField(THREE, group)
  colliders.push(...crystalFieldColliders)
  const { rotor: towerRotor, collider: towerCollider } = addTower(THREE, group)
  colliders.push(towerCollider)
  const { landmark: lake, shimmer } = addLake(THREE, group)
  const stars = addStars(THREE, group)
  const shootingStar = addShootingStar(THREE, group)
  const fireflies = addFireflies(THREE, group)

  return {
    group,
    colliders: Object.freeze(colliders.map((collider) => Object.freeze(collider))),
    animate(seconds) {
      const pulse = 0.5 + 0.5 * Math.sin(seconds * 1.7)
      pyramid.rotation.y = seconds * 0.025
      pillars.rotation.y = seconds * 0.035
      crystalField.rotation.y = -seconds * 0.018
      towerRotor.rotation.y = seconds * 0.42
      lake.rotation.y = seconds * 0.015
      scatteredCrystalMaterial.emissiveIntensity = 0.9 + pulse * 0.7
      landmarkCrystalMaterial.emissiveIntensity = 0.9 + pulse * 1.0
      aurora.rotation.y = Math.sin(seconds * 0.08) * 0.035
      aurora.children[0].material.opacity = 0.1 + pulse * 0.06
      for (let index = 0; index < stars.length; index += 1) {
        const starLayer = stars[index]
        starLayer.material.opacity = 0.42 + 0.4 * (0.5 + 0.5 * Math.sin(seconds * 1.4 + starLayer.phase))
      }
      const starPhase = seconds % 19
      shootingStar.streak.visible = starPhase < 1
      shootingStar.material.opacity = Math.max(0, 1 - starPhase)
      shootingStar.streak.position.set(160 - starPhase * 100, 120 - starPhase * 48, -270)
      shootingStar.streak.rotation.z = -0.42
      for (let index = 0; index < shimmer.length; index += 1) {
        const ripple = shimmer[index]
        const wave = (seconds * 0.22 + ripple.phase) % 1
        ripple.ring.scale.setScalar(0.7 + wave * 2.2)
        ripple.material.opacity = (1 - wave) * 0.45
      }
      updateFireflies(fireflies, seconds)
    },
  }
}
