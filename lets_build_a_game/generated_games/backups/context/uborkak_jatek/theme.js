const palette = {
  background: '#141a4a',
  fog: '#1d2460',
  ground: '#1f5b5a',
  arena: '#2f7d6f',
  accent: '#ffd34d',
  mint: '#5fe3b8',
  lavender: '#b49cff',
  peach: '#ffb38a',
  pink: '#ff8fc7',
  enemy: '#8ee04f',
  obstacle: '#e2553a',
}

const popDuration = 0.7
const popPieceCount = 24
const popColors = ['#ffd34d', '#8ee04f', '#ff8fc7', '#5fe3b8', '#b49cff', '#ffb38a']
const goldenAngle = 2.39996

let kit = null
let instanceCounter = 0

const nextPhase = () => {
  instanceCounter += 1
  return (instanceCounter * goldenAngle) % (Math.PI * 2)
}

const soft = (THREE, color, emissive, intensity) =>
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
const tailPivot = [0, 0.62, 0.55]

const tailCurve = (THREE) =>
  new THREE.CatmullRomCurve3(
    [
      [0, 0.62, 0.55],
      [0, 0.68, 0.92],
      [0, 0.98, 1.12],
      [0, 1.36, 1.08],
      [0, 1.56, 0.86],
    ].map(([x, y, z]) => new THREE.Vector3(x - tailPivot[0], y - tailPivot[1], z - tailPivot[2]))
  )

const buildCat = (THREE) => {
  const part = makePart(THREE)
  const body = new THREE.CapsuleGeometry(0.29, 0.5, 3, 10)
  const stripe = new THREE.TorusGeometry(0.295, 0.035, 4, 16)
  const head = new THREE.SphereGeometry(0.32, 12, 9)
  const muzzle = new THREE.SphereGeometry(0.15, 12, 8)
  const ear = new THREE.ConeGeometry(0.13, 0.3, 10, 1)
  const innerEar = new THREE.ConeGeometry(0.075, 0.19, 8, 1)
  const leg = new THREE.CapsuleGeometry(0.08, 0.26, 2, 6)
  const paw = new THREE.SphereGeometry(0.1, 8, 6)
  const tail = new THREE.TubeGeometry(tailCurve(THREE), 10, 0.065, 5)
  const tailTip = new THREE.SphereGeometry(0.08, 8, 6)
  const eye = new THREE.SphereGeometry(0.075, 8, 6)
  const nose = new THREE.SphereGeometry(0.04, 8, 6)
  const whisker = new THREE.CylinderGeometry(0.006, 0.004, 0.36, 4, 1)
  const collar = new THREE.TorusGeometry(0.21, 0.04, 6, 16)
  const bell = new THREE.SphereGeometry(0.07, 10, 8)

  const legSpots = [
    [-0.17, -0.2],
    [0.17, -0.2],
    [-0.17, 0.42],
    [0.17, 0.42],
  ]
  const earPlacements = sides.map((side) => ({ p: [side * 0.18, 1.4, -0.56], r: [0, 0, -side * 0.28] }))
  const eyePlacements = sides.map((side) => ({ p: [side * 0.14, 1.13, -0.83] }))
  const whiskerPlacements = sides.flatMap((side) =>
    [-0.12, 0, 0.12].map((tilt) => ({
      p: [side * 0.3, 1.0 + tilt * 0.4, -0.86],
      r: [0, 0, Math.PI / 2 + tilt * side],
    }))
  )

  return {
    fur: bake(THREE, [
      part(body, { p: [0, 0.62, 0.1], r: [Math.PI / 2, 0, 0] }),
      ...legSpots.map(([x, z]) => part(leg, { p: [x, 0.26, z] })),
      part(head, { p: [0, 1.08, -0.56], s: [1.15, 0.92, 1] }),
      ...earPlacements.map((placement) => part(ear, placement)),
    ]),
    cream: bake(THREE, [
      part(muzzle, { p: [0, 0.98, -0.8], s: [1.3, 0.8, 0.8] }),
      ...legSpots.map(([x, z]) => part(paw, { p: [x, 0.1, z - 0.02] })),
    ]),
    stripes: bake(THREE, [...[-0.12, 0.14, 0.4].map((z) => part(stripe, { p: [0, 0.62, z] }))]),
    tail: bake(THREE, [part(tail, {})]),
    tailTip: bake(THREE, [part(tailTip, { p: [0, 1.56 - tailPivot[1], 0.86 - tailPivot[2]] })]),
    pink: bake(THREE, [
      ...earPlacements.map((placement) => part(innerEar, { p: [0, -0.03, 0.05] }, transform(THREE, placement))),
      part(nose, { p: [0, 1.03, -0.91] }),
    ]),
    collar: bake(THREE, [part(collar, { p: [0, 0.86, -0.42], r: [1.15, 0, 0] })]),
    bell: bake(THREE, [part(bell, { p: [0, 0.72, -0.6] })]),
    eyes: bake(THREE, eyePlacements.map((placement) => part(eye, placement))),
    pupils: bake(
      THREE,
      eyePlacements.map((placement) => part(eye, { p: [0, 0.01, -0.04], s: [0.45, 0.85, 0.4] }, transform(THREE, placement)))
    ),
    sparkles: bake(
      THREE,
      eyePlacements.map((placement) => part(eye, { p: [0.025, 0.04, -0.07], s: [0.22, 0.22, 0.22] }, transform(THREE, placement)))
    ),
    whiskers: bake(THREE, whiskerPlacements.map((placement) => part(whisker, placement))),
  }
}

const cucumberBody = (THREE) =>
  reshape(THREE, new THREE.CapsuleGeometry(0.36, 0.62, 4, 14), (v) => {
    const ny = v.y / 0.67
    const angle = Math.atan2(v.z, v.x)
    const lump = 1 + 0.045 * Math.sin(7 * angle) * Math.cos(9 * ny)
    v.set(v.x * lump + 0.07 * ny * ny, v.y, v.z * lump)
  })

const buildCucumber = (THREE) => {
  const part = makePart(THREE)
  const bump = new THREE.SphereGeometry(0.045, 6, 4)
  const eye = new THREE.SphereGeometry(0.1, 12, 8)
  const pupil = new THREE.SphereGeometry(0.055, 8, 6)
  const smile = new THREE.TorusGeometry(0.11, 0.025, 6, 12, Math.PI)
  const cheek = new THREE.SphereGeometry(0.06, 8, 6)
  const foot = new THREE.SphereGeometry(0.11, 8, 6)
  const stem = new THREE.CylinderGeometry(0.03, 0.05, 0.12, 6, 1)
  const leaf = new THREE.SphereGeometry(0.1, 8, 6)

  const bumps = Array.from({ length: 14 }, (_, index) => {
    const angle = index * goldenAngle + 2.2
    const y = 0.3 + ((index * 0.37) % 1) * 0.8
    const facing = Math.cos(angle - Math.PI / 2)
    return facing > 0.55 ? null : part(bump, { p: [Math.cos(angle) * 0.37, y, Math.sin(angle) * 0.37] })
  }).filter(Boolean)
  const eyeSpots = sides.map((side) => ({ p: [side * 0.13, 0.98, 0.33] }))

  return {
    body: cucumberBody(THREE),
    bumps: bake(THREE, bumps),
    feet: bake(THREE, [
      ...sides.map((side) => part(foot, { p: [side * 0.17, 0.06, 0.08], s: [1, 0.55, 1.3] })),
      part(stem, { p: [0.07, 1.38, 0] }),
      part(leaf, { p: [0.17, 1.42, 0], s: [1.2, 0.3, 0.6], r: [0, 0, 0.4] }),
    ]),
    eyes: bake(THREE, eyeSpots.map((spot) => part(eye, spot))),
    pupils: bake(THREE, [
      ...eyeSpots.map((spot) => part(pupil, { p: [0, -0.01, 0.07] }, transform(THREE, spot))),
      part(smile, { p: [0, 0.76, 0.36], r: [0, 0, Math.PI] }),
    ]),
    cheeks: bake(THREE, sides.map((side) => part(cheek, { p: [side * 0.22, 0.8, 0.31], s: [1, 0.7, 0.5] }))),
  }
}

const brickSize = [1.0, 0.38, 0.5]

const buildBricks = (THREE) => {
  const part = makePart(THREE)
  const brick = new THREE.BoxGeometry(...brickSize)
  const tuft = new THREE.ConeGeometry(0.09, 0.32, 5, 1)
  const flower = new THREE.SphereGeometry(0.1, 8, 6)
  const base = [
    { p: [-0.52, 0.19, -0.27], r: [0, 0.04, 0] },
    { p: [0.52, 0.19, 0.27], r: [0, -0.05, 0] },
  ]
  const baseDark = [
    { p: [0.52, 0.19, -0.27], r: [0, 0.03, 0] },
    { p: [-0.52, 0.19, 0.27], r: [0, -0.02, 0] },
  ]
  const middle = [{ p: [-0.27, 0.58, 0], r: [0, Math.PI / 2 + 0.06, 0] }]
  const middleDark = [{ p: [0.27, 0.58, 0.02], r: [0, Math.PI / 2 - 0.05, 0] }]
  return {
    light: bake(THREE, [...base, ...middle].map((placement) => part(brick, placement))),
    dark: bake(THREE, [...baseDark, ...middleDark].map((placement) => part(brick, placement))),
    top: bake(THREE, [part(brick, { p: [0, 0.19, 0], r: [0, 0.35, 0], s: [0.95, 1, 1] })]),
    moss: bake(
      THREE,
      [-0.3, -0.1, 0.1, 0.3].map((offset, index) =>
        part(tuft, { p: [0.88 + offset * 0.2, 0.52, -0.5 + offset], r: [0.3 * (index % 2 ? 1 : -1), 0, -0.3] })
      )
    ),
    flower: bake(THREE, [part(flower, { p: [-0.8, 0.45, 0.62] }), part(flower, { p: [0.9, 0.45, 0.55], s: [0.8, 0.8, 0.8] })]),
  }
}

const starShape = (THREE) => {
  const shape = new THREE.Shape()
  Array.from({ length: 10 }, (_, index) => {
    const radius = index % 2 === 0 ? 0.2 : 0.09
    const angle = (index / 10) * Math.PI * 2 + Math.PI / 2
    return [Math.cos(angle) * radius, Math.sin(angle) * radius]
  }).forEach(([x, y], index) => (index === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)))
  shape.closePath()
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false })
  geometry.translate(0, 0, -0.035)
  return geometry
}

const getKit = (THREE) => {
  if (kit) return kit
  kit = {
    cat: buildCat(THREE),
    cucumber: buildCucumber(THREE),
    bricks: buildBricks(THREE),
    star: starShape(THREE),
    bulletHalo: new THREE.SphereGeometry(0.28, 12, 8),
    popPiece: new THREE.CylinderGeometry(0.1, 0.1, 0.035, 8, 1),
    furMat: soft(THREE, '#ffb15c', '#ff8a2a', 0.35),
    creamMat: soft(THREE, '#fff4e0', '#ffe8c8', 0.35),
    stripeMat: soft(THREE, '#c9561c', '#6a2200', 0.25),
    pinkMat: soft(THREE, '#ff8fc7', '#ff5ea8', 0.6),
    collarMat: soft(THREE, '#5fd0ff', '#1d8ad0', 0.7),
    bellMat: soft(THREE, '#ffd34d', '#ffb800', 1.1),
    catEyeMat: new THREE.MeshBasicMaterial({ color: '#9dff6a' }),
    darkMat: new THREE.MeshBasicMaterial({ color: '#141022' }),
    whiteMat: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    cucumberMat: new THREE.MeshPhongMaterial({
      color: '#5fbf2f',
      emissive: '#2e7a12',
      emissiveIntensity: 0.55,
      specular: '#e8ffb0',
      shininess: 50,
    }),
    bumpMat: soft(THREE, '#cfff7a', '#8ee04f', 0.6),
    footMat: soft(THREE, '#2f7d1a', '#1a4a08', 0.4),
    cheekMat: soft(THREE, '#ff9ab8', '#ff6e98', 0.7),
    brickMat: soft(THREE, '#e2553a', '#a3301a', 0.35),
    brickDarkMat: soft(THREE, '#b8432c', '#7a2412', 0.3),
    brickTopMat: soft(THREE, '#f06a45', '#b8381c', 0.4),
    mossMat: soft(THREE, '#5fe3b8', '#2aa77f', 0.55),
    flowerMat: soft(THREE, '#ffd34d', '#ffb800', 1.2),
    starMat: new THREE.MeshBasicMaterial({ color: '#ffd34d' }),
    haloMat: new THREE.MeshBasicMaterial({ color: '#fff0a0', transparent: true, opacity: 0.3, depthWrite: false }),
    popMat: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
  }
  return kit
}

const meshOf = (THREE, geometry, material) => new THREE.Mesh(geometry, material)

const createPlayer = (THREE) => {
  const { cat, ...k } = getKit(THREE)
  const root = new THREE.Group()
  const visual = new THREE.Group()
  const tail = new THREE.Group()
  tail.position.set(...tailPivot)
  tail.add(meshOf(THREE, cat.tail, k.furMat), meshOf(THREE, cat.tailTip, k.creamMat))
  visual.add(
    meshOf(THREE, cat.fur, k.furMat),
    meshOf(THREE, cat.cream, k.creamMat),
    meshOf(THREE, cat.stripes, k.stripeMat),
    meshOf(THREE, cat.pink, k.pinkMat),
    meshOf(THREE, cat.collar, k.collarMat),
    meshOf(THREE, cat.bell, k.bellMat),
    meshOf(THREE, cat.eyes, k.catEyeMat),
    meshOf(THREE, cat.pupils, k.darkMat),
    meshOf(THREE, cat.sparkles, k.whiteMat),
    meshOf(THREE, cat.whiskers, k.whiteMat),
    tail
  )
  root.add(visual)
  root.userData.animate = (seconds, moving = false) => {
    const breath = Math.sin(seconds * 2.4)
    const hop = moving ? Math.abs(Math.sin(seconds * 11)) * 0.12 : 0
    visual.position.y = hop
    visual.scale.set(1 + breath * 0.02, 1 + breath * 0.035, 1)
    visual.rotation.z = moving ? Math.sin(seconds * 11) * 0.05 : 0
    tail.rotation.y = Math.sin(seconds * (moving ? 9 : 4)) * 0.55
    tail.rotation.x = Math.sin(seconds * 2) * 0.08
  }
  return root
}

const createEnemy = (THREE) => {
  const { cucumber, ...k } = getKit(THREE)
  const root = new THREE.Group()
  const visual = new THREE.Group()
  const phase = nextPhase()
  visual.add(
    meshOf(THREE, cucumber.body, k.cucumberMat),
    meshOf(THREE, cucumber.bumps, k.bumpMat),
    meshOf(THREE, cucumber.feet, k.footMat),
    meshOf(THREE, cucumber.eyes, k.whiteMat),
    meshOf(THREE, cucumber.pupils, k.darkMat),
    meshOf(THREE, cucumber.cheeks, k.cheekMat)
  )
  visual.children[0].position.y = 0.67
  root.add(visual)
  root.userData.animate = (seconds) => {
    const speed = 5 + (phase % 1.5)
    const wave = Math.sin(seconds * speed + phase)
    visual.rotation.z = wave * 0.14
    visual.position.y = Math.abs(Math.cos(seconds * speed + phase)) * 0.1
    visual.scale.set(1 + wave * 0.03, 1 - wave * 0.04, 1)
  }
  return root
}

const createObstacle = (THREE) => {
  const { bricks, ...k } = getKit(THREE)
  const root = new THREE.Group()
  const visual = new THREE.Group()
  const top = new THREE.Group()
  const phase = nextPhase()
  top.position.y = 0.77
  top.add(meshOf(THREE, bricks.top, k.brickTopMat))
  visual.add(
    meshOf(THREE, bricks.light, k.brickMat),
    meshOf(THREE, bricks.dark, k.brickDarkMat),
    meshOf(THREE, bricks.moss, k.mossMat),
    meshOf(THREE, bricks.flower, k.flowerMat),
    top
  )
  root.add(visual)
  root.userData.animate = (seconds) => {
    const drift = Math.sin(seconds * 1.4 + phase)
    top.position.y = 0.79 + drift * 0.05
    top.rotation.y = Math.sin(seconds * 0.9 + phase) * 0.12
    top.rotation.z = Math.cos(seconds * 1.3 + phase) * 0.04
  }
  return root
}

const createBullet = (THREE) => {
  const k = getKit(THREE)
  const root = new THREE.Group()
  const visual = new THREE.Group()
  visual.add(new THREE.Mesh(k.star, k.starMat), new THREE.Mesh(k.bulletHalo, k.haloMat))
  root.add(visual)
  root.userData.animate = (seconds) => {
    visual.rotation.y = seconds * 9
    visual.rotation.z = seconds * 3
  }
  return root
}

const popMotion = (index) => {
  const angle = index * goldenAngle
  const speed = 1 + (index % 4) * 0.35
  return {
    angle,
    vx: Math.cos(angle) * speed,
    vy: 2 + (index % 3) * 0.5,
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
      piece.scale.setScalar(scale * 1.2)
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
  name: 'Cica az uborkák ellen',
  palette,
  popDuration,
  createPlayer,
  createEnemy,
  createObstacle,
  createBullet,
  createPop,
}
