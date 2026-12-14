const palette = {
  background: '#0b0620',
  fog: '#0b0620',
  grid1: '#00f0ff',
  grid2: '#2a1670',
  accent: '#00f0ff',
  enemy: '#ff3b1f',
  obstacle: '#c026ff',
}

const popDuration = 0.7
const popPieceCount = 24
const popColors = ['#ff3b1f', '#39ff14', '#ffe14d', '#ff5ec8', '#00f0ff', '#ff3b1f']
const goldenAngle = 2.39996

let kit = null
let characterIndex = 0

const glow = (THREE, color, intensity, base) =>
  new THREE.MeshLambertMaterial({ color: base, emissive: color, emissiveIntensity: intensity })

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

const tomatoBody = (THREE) =>
  reshape(THREE, new THREE.SphereGeometry(0.6, 24, 16), (v) => {
    const ny = v.y / 0.6
    const lobe = 1 + 0.035 * Math.cos(5 * Math.atan2(v.z, v.x)) * (1 - ny * ny)
    const dent = ny > 0.75 ? 0.1 * ((ny - 0.75) / 0.25) ** 2 : 0
    v.set(v.x * lobe, v.y * 0.9 - dent, v.z * lobe)
  })

const pillowBody = (THREE) =>
  reshape(THREE, new THREE.SphereGeometry(1, 24, 16), (v) => {
    const radius = Math.hypot(v.x, v.z)
    const lump = 1 + 0.03 * Math.sin(4 * Math.atan2(v.z, v.x))
    const dimple = 0.14 * Math.max(0, 1 - radius / 0.55) ** 2 * Math.sign(v.y)
    v.set(v.x * 1.12 * lump, v.y * 0.5 - dimple, v.z * 1.12 * lump)
  })

const tailCurve = (THREE) =>
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.62, 0.62),
    new THREE.Vector3(0, 0.66, 0.98),
    new THREE.Vector3(0, 0.95, 1.22),
    new THREE.Vector3(0, 1.35, 1.2),
    new THREE.Vector3(0, 1.55, 0.98),
  ])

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

const buildCat = (THREE) => {
  const part = makePart(THREE)
  const body = new THREE.CapsuleGeometry(0.28, 0.5, 3, 10)
  const stripe = new THREE.TorusGeometry(0.285, 0.022, 4, 16)
  const head = new THREE.SphereGeometry(0.3, 16, 12)
  const ear = new THREE.ConeGeometry(0.12, 0.28, 12, 1)
  const innerEar = new THREE.ConeGeometry(0.07, 0.18, 8, 1)
  const leg = new THREE.CapsuleGeometry(0.075, 0.26, 2, 6)
  const paw = new THREE.SphereGeometry(0.095, 8, 6)
  const tail = new THREE.TubeGeometry(tailCurve(THREE), 14, 0.05, 5)
  const tailTip = new THREE.SphereGeometry(0.065, 8, 6)
  const eye = new THREE.SphereGeometry(0.06, 12, 8)
  const nose = new THREE.SphereGeometry(0.035, 8, 6)
  const whisker = new THREE.CylinderGeometry(0.005, 0.003, 0.4, 4, 1)
  const collar = new THREE.TorusGeometry(0.2, 0.03, 4, 16)
  const bell = new THREE.SphereGeometry(0.055, 10, 8)

  const legSpots = [
    [-0.17, -0.2],
    [0.17, -0.2],
    [-0.17, 0.42],
    [0.17, 0.42],
  ]
  const earPlacements = sides.map((side) => ({ p: [side * 0.17, 1.37, -0.56], r: [0, 0, -side * 0.25] }))
  const eyePlacements = sides.map((side) => ({ p: [side * 0.13, 1.1, -0.8] }))
  const whiskerPlacements = sides.flatMap((side) =>
    [-0.12, 0, 0.12].map((tilt) => ({
      p: [side * 0.34, 1.0 + tilt * 0.4, -0.78],
      r: [0, 0, Math.PI / 2 + tilt * side],
    }))
  )

  return {
    fur: bake(THREE, [
      part(body, { p: [0, 0.62, 0.1], r: [Math.PI / 2, 0, 0] }),
      ...legSpots.map(([x, z]) => part(leg, { p: [x, 0.26, z] })),
    ]),
    stripes: bake(THREE, [
      ...[-0.15, 0.15, 0.4].map((z) => part(stripe, { p: [0, 0.62, z] })),
    ]),
    neon: bake(THREE, [
      ...legSpots.map(([x, z]) => part(paw, { p: [x, 0.096, z - 0.02] })),
    ]),
    pink: bake(THREE, [
      part(nose, { p: [0, 1.0, -0.84] }),
    ]),
    collar: bake(THREE, [part(collar, { p: [0, 0.85, -0.4], r: [1.15, 0, 0] })]),
    head: bake(THREE, [
      part(head, { p: [0, 1.07, -0.55], s: [1.15, 0.9, 1] }),
      ...earPlacements.map((placement) => part(ear, placement)),
    ]),
    innerEars: bake(THREE, earPlacements.map((placement) => part(innerEar, { p: [0, -0.03, 0.05] }, transform(THREE, placement)))),
    eyes: bake(THREE, eyePlacements.map((placement) => part(eye, placement))),
    pupils: bake(
      THREE,
      eyePlacements.map((placement) => part(eye, { p: [0, 0, -0.03], s: [0.3, 0.9, 0.35] }, transform(THREE, placement)))
    ),
    whiskers: bake(THREE, whiskerPlacements.map((placement) => part(whisker, placement))),
    tail,
    tailTip,
    bell,
  }
}

const buildTomatoParts = (THREE) => {
  const part = makePart(THREE)
  const stem = new THREE.CylinderGeometry(0.03, 0.045, 0.2, 8, 1)
  const leaf = new THREE.ConeGeometry(0.1, 0.36, 6, 1)
  const eye = new THREE.SphereGeometry(0.09, 12, 8)
  const pupil = new THREE.SphereGeometry(0.045, 8, 6)
  const brow = new THREE.BoxGeometry(0.2, 0.045, 0.03)
  const cheek = new THREE.SphereGeometry(0.075, 10, 8)
  const highlight = new THREE.SphereGeometry(0.075, 10, 8)

  const leafParts = [0, 1, 2, 3, 4].map((index) =>
    part(
      leaf,
      { p: [0.15, 0, 0], r: [0, 0, -Math.PI / 2 - 0.45], s: [1, 1, 0.3] },
      transform(THREE, { p: [0, 1.0, 0], r: [0, (index * Math.PI * 2) / 5, 0] })
    )
  )
  const faces = sides.map((side) => transform(THREE, { p: [side * 0.2, 0.68, 0.48], r: [0, side * 0.25, 0] }))

  return {
    leaves: bake(THREE, [part(stem, { p: [0, 1.04, 0] }), ...leafParts]),
    eyes: bake(THREE, faces.map((face) => part(eye, {}, face))),
    cheeks: bake(THREE, faces.map((face, index) => part(cheek, { p: [sides[index] * 0.05, -0.17, 0.01], s: [1, 0.55, 0.3] }, face))),
    highlight: bake(THREE, [part(highlight, { p: [-0.19, 0.85, 0.48], s: [0.23, 0.09, 0.04] })]),
    pupils: bake(THREE, faces.map((face) => part(pupil, { p: [0, 0, 0.065] }, face))),
    brows: bake(THREE, [
      ...sides.map((side, index) => part(brow, { p: [0, 0.14, 0.05], r: [0, 0, side * 0.5] }, faces[index])),
    ]),
  }
}

const getKit = (THREE) => {
  if (kit) return kit
  const tomato = buildTomatoParts(THREE)
  kit = {
    cat: buildCat(THREE),
    tomato: tomatoBody(THREE),
    tomatoLeaves: tomato.leaves,
    tomatoEyes: tomato.eyes,
    tomatoPupils: tomato.pupils,
    tomatoBrows: tomato.brows,
    tomatoCheeks: tomato.cheeks,
    tomatoHighlight: tomato.highlight,
    pillow: pillowBody(THREE),
    piping: new THREE.TorusGeometry(1.12, 0.055, 8, 40),
    button: new THREE.SphereGeometry(0.1, 10, 8),
    cheekMat: glow(THREE, '#ff5ec8', 0.7, '#6b1630'),
    highlightMat: new THREE.MeshBasicMaterial({ color: '#ffd1bd' }),
    bellMat: glow(THREE, '#ffe14d', 1.2, '#62430a'),
    bullet: new THREE.SphereGeometry(0.12, 10, 8),
    bulletHalo: new THREE.SphereGeometry(0.26, 12, 8),
    popPiece: new THREE.BoxGeometry(0.14, 0.03, 0.2),
    fur: glow(THREE, palette.accent, 0.3, '#0b2335'),
    furStripe: glow(THREE, palette.accent, 2, '#0a3b45'),
    neonCat: glow(THREE, palette.accent, 1.6, '#0f3a46'),
    pinkMat: glow(THREE, '#ff5ec8', 1.4, '#401030'),
    collarMat: glow(THREE, '#ff5ec8', 2, '#401030'),
    eyeWhite: new THREE.MeshBasicMaterial({ color: '#fff36b' }),
    pupil: new THREE.MeshBasicMaterial({ color: '#0b0620' }),
    whiskerMat: new THREE.MeshBasicMaterial({ color: palette.accent }),
    tomatoMat: new THREE.MeshPhongMaterial({
      color: '#4a0a02',
      emissive: palette.enemy,
      emissiveIntensity: 0.75,
      specular: '#ffb8a8',
      shininess: 70,
    }),
    leafMat: glow(THREE, '#39ff14', 1.1, '#073a07'),
    eyeMat: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    markMat: new THREE.MeshBasicMaterial({ color: '#150400' }),
    pillowMat: glow(THREE, palette.obstacle, 0.55, '#2a0a3a'),
    pipingMat: glow(THREE, '#f0a8ff', 1.4, '#401050'),
    buttonMat: glow(THREE, '#ff5ec8', 1.6, '#401030'),
    bulletMat: new THREE.MeshBasicMaterial({ color: '#c8ffff' }),
    haloMat: new THREE.MeshBasicMaterial({ color: palette.accent, transparent: true, opacity: 0.35 }),
    popMat: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
  }
  return kit
}

const place = (mesh, x, y, z) => {
  mesh.position.set(x, y, z)
  return mesh
}

const createPlayer = (THREE) => {
  const { cat, ...k } = getKit(THREE)
  const group = new THREE.Group()
  const visual = new THREE.Group()
  const head = new THREE.Group()
  const eyes = new THREE.Group()
  const tail = new THREE.Group()
  const phase = characterIndex++ * goldenAngle
  visual.add(new THREE.Mesh(cat.fur, k.fur), new THREE.Mesh(cat.stripes, k.furStripe), new THREE.Mesh(cat.neon, k.neonCat))
  head.add(
    new THREE.Mesh(cat.head, k.neonCat),
    new THREE.Mesh(cat.innerEars, k.pinkMat),
    new THREE.Mesh(cat.pink, k.pinkMat),
    new THREE.Mesh(cat.whiskers, k.whiskerMat)
  )
  eyes.add(new THREE.Mesh(cat.eyes, k.eyeWhite), new THREE.Mesh(cat.pupils, k.pupil))
  tail.position.set(0, 0.62, 0.62)
  tail.add(place(new THREE.Mesh(cat.tail, k.neonCat), 0, -0.62, -0.62))
  tail.add(place(new THREE.Mesh(cat.tailTip, k.furStripe), 0, 0.93, 0.36))
  visual.add(head, eyes, tail, new THREE.Mesh(cat.collar, k.collarMat))
  visual.add(place(new THREE.Mesh(cat.bell, k.bellMat), 0, 0.78, -0.63))
  group.add(visual)
  group.userData.animate = (seconds, context = {}) => {
    const moving = context.moving === true
    const phaseTime = seconds * (moving ? 10 : 2.4) + phase
    visual.position.y = (moving ? 0.1 : 0.015) * (0.5 + 0.5 * Math.sin(phaseTime))
    visual.scale.y = 1 + Math.sin(seconds * 2.2 + phase) * 0.018
    head.position.y = Math.sin(phaseTime + 0.7) * (moving ? 0.035 : 0.012)
    head.rotation.z = Math.sin(seconds * 3.1 + phase) * 0.025
    tail.rotation.x = Math.sin(seconds * (moving ? 12 : 5) + phase) * (moving ? 0.22 : 0.11)
    tail.rotation.z = Math.sin(seconds * (moving ? 10 : 3) + phase) * 0.12
    const blink = Math.max(0, 1 - Math.abs(((seconds + phase) % 3.7) - 1.85) / 0.09)
    eyes.scale.y = 1 - blink * 0.88
    eyes.position.y = 1.1 * (1 - eyes.scale.y)
  }
  return group
}

const createEnemy = (THREE) => {
  const k = getKit(THREE)
  const tomato = new THREE.Group()
  const visual = new THREE.Group()
  const leaves = new THREE.Group()
  const eyes = new THREE.Mesh(k.tomatoEyes, k.eyeMat)
  const pupils = new THREE.Mesh(k.tomatoPupils, k.markMat)
  const phase = characterIndex++ * goldenAngle
  const speed = 5 + (characterIndex % 4) * 0.45
  leaves.add(new THREE.Mesh(k.tomatoLeaves, k.leafMat))
  visual.add(
    place(new THREE.Mesh(k.tomato, k.tomatoMat), 0, 0.54, 0),
    leaves,
    eyes,
    pupils,
    new THREE.Mesh(k.tomatoBrows, k.markMat),
    new THREE.Mesh(k.tomatoCheeks, k.cheekMat),
    new THREE.Mesh(k.tomatoHighlight, k.highlightMat)
  )
  tomato.add(visual)
  tomato.userData.animate = (seconds) => {
    const hop = Math.abs(Math.sin(seconds * speed + phase))
    const landing = Math.max(0, 1 - hop * 8)
    visual.position.y = hop * 0.35
    visual.scale.set(1 + landing * 0.08, 1 - landing * 0.14 + hop * 0.12, 1 + landing * 0.08)
    visual.rotation.x = -0.08 - hop * 0.09
    leaves.rotation.y = Math.sin(seconds * speed * 0.7 + phase) * 0.14
    leaves.rotation.z = Math.sin(seconds * speed + phase) * 0.08
    const blink = Math.max(0, 1 - Math.abs(((seconds + phase) % 3.1) - 1.55) / 0.08)
    eyes.scale.y = 1 - blink * 0.9
    pupils.scale.y = eyes.scale.y
    const eyeOffset = 0.68 * (1 - eyes.scale.y)
    eyes.position.y = eyeOffset
    pupils.position.y = eyeOffset
  }
  return tomato
}

const createObstacle = (THREE) => {
  const k = getKit(THREE)
  const pillow = new THREE.Group()
  const visual = new THREE.Group()
  const piping = new THREE.Mesh(k.piping, k.pipingMat)
  const button = place(new THREE.Mesh(k.button, k.buttonMat), 0, 0.88, 0)
  const phase = characterIndex++ * goldenAngle
  piping.rotation.x = Math.PI / 2
  visual.add(
    place(new THREE.Mesh(k.pillow, k.pillowMat), 0, 0.5, 0),
    place(piping, 0, 0.5, 0),
    button
  )
  pillow.add(visual)
  pillow.userData.animate = (seconds) => {
    const pulse = Math.sin(seconds * 2 + phase)
    visual.position.y = Math.sin(seconds * 1.4 + phase) * 0.035
    visual.rotation.z = Math.sin(seconds * 0.8 + phase) * 0.025
    button.scale.setScalar(1 + pulse * 0.08)
  }
  return pillow
}

const createBullet = (THREE) => {
  const k = getKit(THREE)
  const bullet = new THREE.Group()
  bullet.add(new THREE.Mesh(k.bullet, k.bulletMat), new THREE.Mesh(k.bulletHalo, k.haloMat))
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
      piece.scale.setScalar(scale)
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
  name: 'Cyber Cat vs Tomatoes',
  palette,
  popDuration,
  createPlayer,
  createEnemy,
  createObstacle,
  createBullet,
  createPop,
}
