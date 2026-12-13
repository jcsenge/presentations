const palette = {
  background: '#141a4a',
  fog: '#1b2360',
  ground: '#2f7f6f',
  arena: '#3f9c86',
  accent: '#ffd34d',
  enemy: '#6fdc3c',
  obstacle: '#b79cff',
}

const popDuration = 0.7
const popPieceCount = 24
const popColors = ['#ffd34d', '#ff8fb3', '#8ff0d0', '#b79cff', '#ffffff', '#ffb27a']
const goldenAngle = 2.39996

let kit = null
let enemyCount = 0
let obstacleCount = 0

const soft = (THREE, color, emissive = '#000000', intensity = 0) =>
  new THREE.MeshLambertMaterial({ color, emissive, emissiveIntensity: intensity })

const reshape = (THREE, geometry, move) => {
  const positions = geometry.attributes.position
  const vertex = new THREE.Vector3()
  for (let i = 0; i < positions.count; i++) {
    vertex.fromBufferAttribute(positions, i)
    move(vertex)
    positions.setXYZ(i, vertex.x, vertex.y, vertex.z)
  }
  geometry.computeVertexNormals()
  return geometry
}

const transform = (THREE, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] }) => {
  const object = new THREE.Object3D()
  object.position.set(...p)
  object.rotation.set(...r)
  object.scale.set(...s)
  object.updateMatrix()
  return object.matrix.clone()
}

const makePart = (THREE) => (geometry, placement, parent) => {
  const matrix = transform(THREE, placement)
  return { geometry, matrix: parent ? parent.clone().multiply(matrix) : matrix }
}

const bake = (THREE, parts) => {
  const positions = []
  const normals = []
  const indices = []
  let offset = 0
  parts.forEach(({ geometry, matrix }) => {
    const moved = geometry.clone().applyMatrix4(matrix)
    moved.attributes.position.array.forEach((value) => positions.push(value))
    moved.attributes.normal.array.forEach((value) => normals.push(value))
    moved.index.array.forEach((value) => indices.push(value + offset))
    offset += moved.attributes.position.count
    moved.dispose()
  })
  const merged = new THREE.BufferGeometry()
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  merged.setIndex(indices)
  return merged
}

const sides = [-1, 1]

const buildHen = (THREE) => {
  const part = makePart(THREE)
  const body = new THREE.SphereGeometry(0.36, 16, 12)
  const head = new THREE.SphereGeometry(0.22, 14, 10)
  const beak = new THREE.ConeGeometry(0.07, 0.18, 8, 1)
  const comb = new THREE.SphereGeometry(0.075, 8, 6)
  const wattle = new THREE.SphereGeometry(0.05, 8, 6)
  const eye = new THREE.SphereGeometry(0.045, 8, 6)
  const shine = new THREE.SphereGeometry(0.016, 6, 4)
  const leg = new THREE.CylinderGeometry(0.03, 0.03, 0.26, 6, 1)
  const toe = new THREE.BoxGeometry(0.04, 0.03, 0.16)
  const wing = new THREE.SphereGeometry(0.2, 10, 8)
  const feather = new THREE.ConeGeometry(0.09, 0.4, 6, 1)
  const scarf = new THREE.TorusGeometry(0.17, 0.045, 6, 16)
  const eyeSpots = sides.map((side) => ({ p: [side * 0.12, 1.12, -0.36] }))
  const toeAngles = [-0.5, 0, 0.5]

  return {
    feathers: bake(THREE, [
      part(body, { p: [0, 0.6, 0.04], s: [1, 0.95, 1.15] }),
      part(head, { p: [0, 1.06, -0.24] }),
    ]),
    wing: bake(THREE, [part(wing, { p: [0, 0, 0.05], s: [0.35, 0.8, 1.2] })]),
    tail: bake(THREE, [
      part(feather, { p: [0, 0.18, 0.12], r: [0.7, 0, 0] }),
      part(feather, { p: [-0.1, 0.14, 0.1], r: [0.8, 0, 0.4] }),
      part(feather, { p: [0.1, 0.14, 0.1], r: [0.8, 0, -0.4] }),
    ]),
    red: bake(THREE, [
      part(comb, { p: [0, 1.29, -0.3] }),
      part(comb, { p: [0, 1.31, -0.2], s: [1.1, 1.2, 1.1] }),
      part(comb, { p: [0, 1.27, -0.1] }),
      part(wattle, { p: [0, 0.92, -0.42], s: [0.8, 1.3, 0.8] }),
    ]),
    gold: bake(THREE, [
      part(beak, { p: [0, 1.04, -0.5], r: [-Math.PI / 2, 0, 0] }),
      ...sides.map((side) => part(leg, { p: [side * 0.13, 0.15, 0.04] })),
      ...sides.flatMap((side) =>
        toeAngles.map((angle) => part(toe, { p: [side * 0.13, 0.015, -0.02], r: [0, angle, 0] }))
      ),
    ]),
    scarf: bake(THREE, [part(scarf, { p: [0, 0.88, -0.18], r: [1.3, 0, 0] })]),
    eyes: bake(THREE, eyeSpots.map((spot) => part(eye, spot))),
    shine: bake(
      THREE,
      eyeSpots.map((spot) => part(shine, { p: [0.012, 0.018, -0.035] }, transform(THREE, spot)))
    ),
  }
}

const cucumberBody = (THREE) =>
  reshape(THREE, new THREE.CapsuleGeometry(0.32, 0.56, 6, 14), (v) => {
    const angle = Math.atan2(v.z, v.x)
    const ridge = 1 + 0.05 * Math.cos(6 * angle)
    const belly = 1 + 0.08 * Math.cos((v.y / 0.6) * Math.PI * 0.5)
    v.set(v.x * ridge * belly, v.y, v.z * ridge * belly)
  })

const buildCucumber = (THREE) => {
  const part = makePart(THREE)
  const wart = new THREE.SphereGeometry(0.035, 6, 4)
  const eye = new THREE.SphereGeometry(0.11, 12, 8)
  const pupil = new THREE.SphereGeometry(0.055, 8, 6)
  const shine = new THREE.SphereGeometry(0.02, 6, 4)
  const smile = new THREE.TorusGeometry(0.1, 0.022, 6, 12, Math.PI)
  const cheek = new THREE.SphereGeometry(0.06, 8, 6)
  const petal = new THREE.ConeGeometry(0.07, 0.2, 5, 1)
  const center = new THREE.SphereGeometry(0.05, 8, 6)
  const stem = new THREE.CylinderGeometry(0.03, 0.05, 0.12, 6, 1)
  const arm = new THREE.CapsuleGeometry(0.05, 0.16, 2, 6)
  const wartSpots = Array.from({ length: 14 }, (_, index) => {
    const angle = index * goldenAngle
    const y = 0.25 + ((index * 0.37) % 1) * 0.75
    return { p: [Math.cos(angle) * 0.35, y, Math.sin(angle) * 0.35] }
  }).filter(({ p }) => !(p[2] > 0.15 && p[1] > 0.6 && Math.abs(p[0]) < 0.3))
  const eyeSpots = sides.map((side) => transform(THREE, { p: [side * 0.13, 0.86, 0.29] }))

  return {
    body: bake(THREE, [part(cucumberBody(THREE), { p: [0, 0.6, 0] })]),
    warts: bake(THREE, [
      ...wartSpots.map((spot) => part(wart, spot)),
      ...sides.map((side) => part(arm, { p: [side * 0.38, 0.55, 0.05], r: [0, 0, side * 0.7] })),
      part(stem, { p: [0, 1.24, 0] }),
    ]),
    eyes: bake(THREE, eyeSpots.map((spot) => part(eye, {}, spot))),
    pupils: bake(THREE, eyeSpots.map((spot) => part(pupil, { p: [0, -0.01, 0.075] }, spot))),
    shine: bake(THREE, eyeSpots.map((spot) => part(shine, { p: [0.025, 0.025, 0.12] }, spot))),
    smile: bake(THREE, [part(smile, { p: [0, 0.68, 0.33], r: [0.25, 0, Math.PI] })]),
    cheeks: bake(THREE, sides.map((side) => part(cheek, { p: [side * 0.22, 0.7, 0.28], s: [1, 0.6, 0.5] }))),
    flower: bake(THREE, [
      ...[0, 1, 2, 3, 4].map((index) =>
        part(
          petal,
          { p: [0.08, 0, 0], r: [0, 0, -Math.PI / 2 - 0.3] },
          transform(THREE, { p: [0, 1.32, 0], r: [0, (index * Math.PI * 2) / 5, 0] })
        )
      ),
    ]),
    flowerCenter: bake(THREE, [part(center, { p: [0, 1.34, 0] })]),
  }
}

const canopyBlob = (THREE, radius) =>
  reshape(THREE, new THREE.SphereGeometry(radius, 9, 6), (v) => {
    const lump = 1 + 0.08 * Math.sin(v.x * 7) * Math.cos(v.z * 6)
    v.set(v.x * lump, v.y * 0.85 * lump, v.z * lump)
  })

const buildTree = (THREE) => {
  const part = makePart(THREE)
  const trunk = new THREE.CylinderGeometry(0.16, 0.3, 1.4, 8, 1)
  const root = new THREE.ConeGeometry(0.42, 0.3, 8, 1)
  const fruit = new THREE.SphereGeometry(0.1, 8, 6)
  const fruitSpots = Array.from({ length: 7 }, (_, index) => {
    const angle = index * goldenAngle
    const y = 1.75 + (index % 3) * 0.35
    return { p: [Math.cos(angle) * 0.78, y, Math.sin(angle) * 0.78] }
  })
  return {
    trunk: bake(THREE, [part(trunk, { p: [0, 0.7, 0] }), part(root, { p: [0, 0.15, 0] })]),
    canopy: bake(THREE, [
      part(canopyBlob(THREE, 0.85), { p: [0, 1.8, 0] }),
      part(canopyBlob(THREE, 0.62), { p: [0.32, 2.45, 0.1] }),
      part(canopyBlob(THREE, 0.5), { p: [-0.3, 2.6, -0.15] }),
    ]),
    fruit: bake(THREE, fruitSpots.map((spot) => part(fruit, spot))),
  }
}

const starShape = (THREE, outer, inner) => {
  const shape = new THREE.Shape()
  Array.from({ length: 10 }, (_, index) => {
    const radius = index % 2 === 0 ? outer : inner
    const angle = (index / 10) * Math.PI * 2 + Math.PI / 2
    return [Math.cos(angle) * radius, Math.sin(angle) * radius]
  }).forEach(([x, y], index) => (index === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)))
  shape.closePath()
  return shape
}

const getKit = (THREE) => {
  if (kit) return kit
  const star = new THREE.ExtrudeGeometry(starShape(THREE, 0.2, 0.09), { depth: 0.06, bevelEnabled: false })
  star.center()
  kit = {
    hen: buildHen(THREE),
    cucumber: buildCucumber(THREE),
    tree: buildTree(THREE),
    star,
    bulletHalo: new THREE.SphereGeometry(0.26, 12, 8),
    popPiece: new THREE.BoxGeometry(0.14, 0.03, 0.2),
    henFeather: soft(THREE, '#fffaf0', '#fff1d6', 0.25),
    henWing: soft(THREE, '#f3e6cf', '#ffe9c4', 0.15),
    henTail: soft(THREE, '#ffd34d', '#ffb000', 0.6),
    henRed: soft(THREE, '#ff3d5a', '#ff2a4a', 0.5),
    henGold: soft(THREE, '#ffb627', '#ff9a00', 0.5),
    henScarf: soft(THREE, '#8ff0ff', '#3fd8ff', 0.8),
    darkEye: new THREE.MeshBasicMaterial({ color: '#1a1030' }),
    white: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    cucumberSkin: new THREE.MeshPhongMaterial({
      color: '#4fbf2a',
      emissive: '#2f8f10',
      emissiveIntensity: 0.55,
      specular: '#e8ffd0',
      shininess: 60,
    }),
    cucumberWart: soft(THREE, '#a8f06a', '#6fd030', 0.5),
    cheekMat: soft(THREE, '#ffa07a', '#ff8060', 0.6),
    flowerMat: soft(THREE, '#ffd34d', '#ffc000', 0.9),
    flowerCenterMat: soft(THREE, '#ff9a3c', '#ff7a00', 0.8),
    trunkMat: soft(THREE, '#7a5a8c', '#3a2050', 0.3),
    canopyMat: soft(THREE, '#c9b2ff', '#8f6fe0', 0.35),
    fruitMat: soft(THREE, '#ffd34d', '#ffb000', 1.2),
    starMat: new THREE.MeshBasicMaterial({ color: '#ffe066' }),
    haloMat: new THREE.MeshBasicMaterial({ color: '#ffd34d', transparent: true, opacity: 0.3, depthWrite: false }),
    popMat: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
  }
  return kit
}

const meshesOf = (THREE, pairs) => pairs.map(([geometry, material]) => new THREE.Mesh(geometry, material))

const createPlayer = (THREE) => {
  const { hen, ...k } = getKit(THREE)
  const root = new THREE.Group()
  const visual = new THREE.Group()
  const tail = new THREE.Group()
  tail.position.set(0, 0.68, 0.36)
  tail.add(new THREE.Mesh(hen.tail, k.henTail))
  const wings = sides.map((side) => {
    const wing = new THREE.Group()
    wing.position.set(side * 0.36, 0.72, 0.04)
    wing.add(new THREE.Mesh(hen.wing, k.henWing))
    return wing
  })
  visual.add(
    ...meshesOf(THREE, [
      [hen.feathers, k.henFeather],
      [hen.red, k.henRed],
      [hen.gold, k.henGold],
      [hen.scarf, k.henScarf],
      [hen.eyes, k.darkEye],
      [hen.shine, k.white],
    ]),
    tail,
    ...wings
  )
  root.add(visual)
  root.userData.moving = false
  root.userData.animate = (seconds) => {
    const hop = root.userData.moving ? Math.abs(Math.sin(seconds * 11)) * 0.14 : 0
    const breath = Math.sin(seconds * 2.4) * 0.035
    visual.position.y = hop
    visual.scale.set(1 - breath * 0.5, 1 + breath, 1 - breath * 0.5)
    tail.rotation.y = Math.sin(seconds * 9) * 0.45
    const flap = root.userData.moving ? 0.5 + Math.sin(seconds * 18) * 0.35 : 0.08 + Math.sin(seconds * 2.4) * 0.06
    wings.forEach((wing, index) => (wing.rotation.z = sides[index] * flap))
  }
  return root
}

const createEnemy = (THREE) => {
  const { cucumber, ...k } = getKit(THREE)
  const root = new THREE.Group()
  const visual = new THREE.Group()
  const flower = new THREE.Group()
  flower.add(...meshesOf(THREE, [[cucumber.flower, k.flowerMat], [cucumber.flowerCenter, k.flowerCenterMat]]))
  visual.add(
    ...meshesOf(THREE, [
      [cucumber.body, k.cucumberSkin],
      [cucumber.warts, k.cucumberWart],
      [cucumber.eyes, k.white],
      [cucumber.pupils, k.darkEye],
      [cucumber.shine, k.white],
      [cucumber.smile, k.darkEye],
      [cucumber.cheeks, k.cheekMat],
    ]),
    flower
  )
  root.add(visual)
  const phase = (enemyCount++ * goldenAngle) % (Math.PI * 2)
  root.userData.animate = (seconds) => {
    const t = seconds * 4.2 + phase
    visual.position.y = Math.abs(Math.sin(t)) * 0.12
    visual.rotation.z = Math.sin(t * 0.5) * 0.14
    visual.scale.set(1 + Math.cos(t * 2) * 0.04, 1 - Math.cos(t * 2) * 0.05, 1 + Math.cos(t * 2) * 0.04)
    flower.rotation.y = seconds * 1.5 + phase
  }
  return root
}

const createObstacle = (THREE) => {
  const { tree, ...k } = getKit(THREE)
  const root = new THREE.Group()
  const crown = new THREE.Group()
  crown.position.y = 1.3
  const crownMeshes = meshesOf(THREE, [
    [tree.canopy, k.canopyMat],
    [tree.fruit, k.fruitMat],
  ])
  crownMeshes.forEach((mesh) => (mesh.position.y = -1.3))
  crown.add(...crownMeshes)
  root.add(new THREE.Mesh(tree.trunk, k.trunkMat), crown)
  const phase = obstacleCount++ * 1.7
  root.userData.animate = (seconds) => {
    crown.rotation.z = Math.sin(seconds * 1.2 + phase) * 0.04
    crown.rotation.x = Math.cos(seconds * 0.9 + phase) * 0.03
  }
  return root
}

const createBullet = (THREE) => {
  const k = getKit(THREE)
  const bullet = new THREE.Group()
  const star = new THREE.Mesh(k.star, k.starMat)
  bullet.add(star, new THREE.Mesh(k.bulletHalo, k.haloMat))
  bullet.userData.animate = (seconds) => {
    star.rotation.y = seconds * 9
    star.rotation.z = seconds * 3
  }
  return bullet
}

const popMotion = (index) => {
  const angle = index * goldenAngle
  const speed = 0.8 + (index % 4) * 0.3
  return {
    angle,
    vx: Math.cos(angle) * speed,
    vy: 1.8 + (index % 3) * 0.4,
    vz: Math.sin(angle) * speed,
  }
}

const createPop = (THREE) => {
  const k = getKit(THREE)
  const pop = new THREE.InstancedMesh(k.popPiece, k.popMat, popPieceCount)
  const motions = Array.from({ length: popPieceCount }, (_, index) => popMotion(index))
  const piece = new THREE.Object3D()
  const color = new THREE.Color()
  pop.frustumCulled = false
  motions.forEach((_, index) => pop.setColorAt(index, color.set(popColors[index % popColors.length])))

  const writePieces = (seconds) => {
    const scale = Math.max(0, 1 - seconds / popDuration)
    motions.forEach(({ angle, vx, vy, vz }, index) => {
      piece.position.set(vx * seconds, 0.6 + vy * seconds - 4.5 * seconds * seconds, vz * seconds)
      piece.rotation.set(seconds * (index + 3), angle + seconds * 4, seconds * 3)
      piece.scale.setScalar(scale * 1.3)
      piece.updateMatrix()
      pop.setMatrixAt(index, piece.matrix)
    })
    pop.instanceMatrix.needsUpdate = true
  }

  pop.userData.update = (seconds) => {
    const alive = seconds < popDuration
    writePieces(alive ? seconds : popDuration)
    pop.visible = alive
    return alive
  }
  pop.userData.update(0)
  return pop
}

export const theme = {
  name: 'Space Hen vs Cucumbers',
  palette,
  popDuration,
  createPlayer,
  createEnemy,
  createObstacle,
  createBullet,
  createPop,
}
