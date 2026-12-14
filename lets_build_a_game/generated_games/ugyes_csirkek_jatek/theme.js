const palette = {
  background: '#2a2350',
  fog: '#7a5a8c',
  grid1: '#ffd23f',
  grid2: '#3e6b34',
  accent: '#ffd23f',
  enemy: '#fff6e8',
  obstacle: '#3f9d3a',
}

const colors = {
  koboldBody: '#e8662a',
  koboldBelly: '#ffd166',
  horn: '#fff1d0',
  koboldEye: '#ffe14d',
  comb: '#e53935',
  beak: '#ffb300',
  ink: '#1a1020',
  white: '#ffffff',
  cucumberStripe: '#2a6e27',
  cucumberBump: '#a6e07a',
  flower: '#ffe14d',
  star: '#ffd23f',
}

const popDuration = 0.7
const popPieceCount = 24
const popColors = ['#ffffff', '#fff6e8', '#ffd23f', '#e53935', '#ff8a1f', '#ffffff']
const goldenAngle = 2.39996
const sides = [-1, 1]

let kit = null
let characterIndex = 0

const transform = (THREE, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] }) => {
  const object = new THREE.Object3D()
  object.position.set(...p)
  object.rotation.set(...r)
  object.scale.set(...s)
  object.updateMatrix()
  return object.matrix.clone()
}

const part = (THREE, geometry, placement, parent) => {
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

const toon = (THREE, color, emissive = '#000000', emissiveIntensity = 0) =>
  new THREE.MeshLambertMaterial({ color, emissive, emissiveIntensity })

const basic = (THREE, color) => new THREE.MeshBasicMaterial({ color })

const buildKobold = (THREE) => {
  const sphere = new THREE.SphereGeometry(1, 14, 10)
  const smallSphere = new THREE.SphereGeometry(1, 8, 6)
  const cone = new THREE.ConeGeometry(1, 1, 8, 1)
  const leg = new THREE.CapsuleGeometry(0.09, 0.14, 2, 6)
  const wing = new THREE.ConeGeometry(0.16, 0.32, 3, 1)
  const tailSegment = new THREE.ConeGeometry(0.11, 0.5, 8, 1)
  const eyePlacements = sides.map((side) => ({ p: [side * 0.12, 1.08, -0.3], s: [0.09, 0.11, 0.06] }))
  return {
    body: bake(THREE, [
      part(THREE, sphere, { p: [0, 0.55, 0], s: [0.36, 0.4, 0.34] }),
      part(THREE, sphere, { p: [0, 1.02, -0.08], s: [0.3, 0.27, 0.28] }),
      part(THREE, sphere, { p: [0, 0.96, -0.3], s: [0.16, 0.11, 0.1] }),
      ...sides.map((side) => part(THREE, leg, { p: [side * 0.17, 0.16, -0.02] })),
      ...sides.map((side) => part(THREE, leg, { p: [side * 0.36, 0.6, -0.08], r: [0.4, 0, side * 0.5] })),
    ]),
    belly: bake(THREE, [
      part(THREE, sphere, { p: [0, 0.52, -0.16], s: [0.26, 0.3, 0.2] }),
      ...sides.map((side) => part(THREE, smallSphere, { p: [side * 0.17, 0.05, -0.08], s: [0.11, 0.05, 0.14] })),
    ]),
    horns: bake(THREE, [
      ...sides.map((side) => part(THREE, cone, { p: [side * 0.15, 1.3, -0.02], r: [-0.3, 0, -side * 0.35], s: [0.06, 0.2, 0.06] })),
      ...sides.map((side) => part(THREE, wing, { p: [side * 0.24, 0.85, 0.3], r: [0.6, side * 0.4, -side * 1.1], s: [1, 1, 0.25] })),
    ]),
    eyes: bake(THREE, eyePlacements.map((placement) => part(THREE, smallSphere, placement))),
    pupils: bake(THREE, eyePlacements.map((placement) => part(THREE, smallSphere, { p: [0, 0, -0.75], s: [0.45, 0.8, 0.4] }, transform(THREE, placement)))),
    nostrils: bake(THREE, sides.map((side) => part(THREE, smallSphere, { p: [side * 0.05, 0.99, -0.39], s: [0.02, 0.02, 0.02] }))),
    tail: bake(THREE, [part(THREE, tailSegment, { p: [0, 0, 0.24], r: [Math.PI / 2 + 0.3, 0, 0] })]),
  }
}

const buildChicken = (THREE) => {
  const sphere = new THREE.SphereGeometry(1, 12, 9)
  const smallSphere = new THREE.SphereGeometry(1, 8, 6)
  const cone = new THREE.ConeGeometry(1, 1, 8, 1)
  const stick = new THREE.CylinderGeometry(0.025, 0.025, 0.22, 5, 1)
  const toe = new THREE.BoxGeometry(0.04, 0.03, 0.14)
  const eyePlacements = sides.map((side) => ({ p: [side * 0.11, 0.38 + 0.02, 0.17], s: [0.05, 0.05, 0.04] }))
  return {
    body: bake(THREE, [
      part(THREE, sphere, { p: [0, 0.52, 0], s: [0.36, 0.32, 0.4] }),
      part(THREE, cone, { p: [0, 0.72, -0.36], r: [-0.9, 0, 0], s: [0.18, 0.3, 0.1] }),
    ]),
    wing: bake(THREE, [part(THREE, sphere, { p: [0, -0.04, 0], s: [0.07, 0.17, 0.25] })]),
    head: bake(THREE, [part(THREE, sphere, { p: [0, 0.3, 0.08], s: [0.21, 0.22, 0.2] })]),
    comb: bake(THREE, [
      ...[-0.07, 0.02, 0.11].map((z, index) => part(THREE, smallSphere, { p: [0, 0.53 + (index === 1 ? 0.03 : 0), z], s: [0.04, 0.08, 0.06] })),
      part(THREE, smallSphere, { p: [0, 0.2, 0.27], s: [0.035, 0.07, 0.04] }),
    ]),
    beak: bake(THREE, [part(THREE, cone, { p: [0, 0.31, 0.32], r: [Math.PI / 2, 0, 0], s: [0.06, 0.13, 0.05] })]),
    feet: bake(THREE, sides.flatMap((side) => [
      part(THREE, stick, { p: [side * 0.13, 0.15, 0.02] }),
      ...[-0.4, 0, 0.4].map((spread) => part(THREE, toe, { p: [side * 0.13 + Math.sin(spread) * 0.06, 0.015, 0.07], r: [0, spread, 0] })),
    ])),
    eyes: bake(THREE, eyePlacements.map((placement) => part(THREE, smallSphere, placement))),
    sparkles: bake(THREE, eyePlacements.map((placement) => part(THREE, smallSphere, { p: [0.3, 0.35, 0.8], s: [0.35, 0.35, 0.35] }, transform(THREE, placement)))),
  }
}

const buildCucumber = (THREE) => {
  const capsule = new THREE.CapsuleGeometry(1, 1, 4, 10)
  const smallSphere = new THREE.SphereGeometry(1, 6, 4)
  const stripe = new THREE.CapsuleGeometry(1, 1, 1, 4)
  const petal = new THREE.ConeGeometry(0.07, 0.14, 4, 1)
  const stems = [
    { x: 0, z: 0, height: 1.3, radius: 0.32, tilt: 0 },
    { x: 0.55, z: 0.25, height: 0.9, radius: 0.26, tilt: -0.18 },
    { x: -0.45, z: 0.4, height: 0.75, radius: 0.24, tilt: 0.2 },
  ]
  const frameOf = ({ x, z, tilt }) => transform(THREE, { p: [x, 0, z], r: [tilt * 0.4, 0, tilt] })
  const capsuleOf = ({ height, radius }) => ({ p: [0, height / 2 + radius, 0], s: [radius, height / 2, radius] })
  return {
    body: bake(THREE, stems.map((stem) => part(THREE, capsule, capsuleOf(stem), frameOf(stem)))),
    stripes: bake(THREE, stems.flatMap((stem) =>
      [0, 1, 2, 3, 4, 5].map((index) => {
        const angle = (index * Math.PI) / 3
        return part(THREE, stripe, {
          p: [Math.cos(angle) * stem.radius * 0.93, stem.height / 2 + stem.radius, Math.sin(angle) * stem.radius * 0.93],
          s: [0.03, stem.height / 2, 0.03],
        }, frameOf(stem))
      })
    )),
    bumps: bake(THREE, stems.flatMap((stem) =>
      [0, 1, 2, 3, 4, 5, 6, 7].map((index) => {
        const angle = index * goldenAngle + Math.PI / 6
        const y = stem.radius + 0.1 + ((index * 0.37) % 1) * stem.height * 0.85
        return part(THREE, smallSphere, { p: [Math.cos(angle) * stem.radius, y, Math.sin(angle) * stem.radius], s: [0.035, 0.035, 0.035] }, frameOf(stem))
      })
    )),
    flower: bake(THREE, [0, 1, 2, 3, 4].map((index) =>
      part(THREE, petal, { p: [0.06, 0, 0], r: [0, 0, -Math.PI / 2] }, transform(THREE, { p: [0, stems[0].height + stems[0].radius * 2 + 0.02, 0], r: [0, (index * Math.PI * 2) / 5, 0] }))
    )),
  }
}

const buildStar = (THREE) => {
  const shape = new THREE.Shape()
  Array.from({ length: 10 }, (_, index) => {
    const radius = index % 2 === 0 ? 0.2 : 0.09
    const angle = (index * Math.PI) / 5 + Math.PI / 2
    return [Math.cos(angle) * radius, Math.sin(angle) * radius]
  }).forEach(([x, y], index) => (index === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)))
  shape.closePath()
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false })
  geometry.translate(0, 0, -0.03)
  return geometry
}

const getKit = (THREE) => {
  if (kit) return kit
  kit = {
    kobold: buildKobold(THREE),
    chicken: buildChicken(THREE),
    cucumber: buildCucumber(THREE),
    star: buildStar(THREE),
    starHalo: new THREE.SphereGeometry(0.24, 10, 8),
    popPiece: new THREE.BoxGeometry(0.08, 0.02, 0.18),
    koboldMat: toon(THREE, colors.koboldBody, colors.koboldBody, 0.15),
    bellyMat: toon(THREE, colors.koboldBelly, colors.koboldBelly, 0.15),
    hornMat: toon(THREE, colors.horn),
    koboldEyeMat: basic(THREE, colors.koboldEye),
    inkMat: basic(THREE, colors.ink),
    chickenMat: toon(THREE, palette.enemy, palette.enemy, 0.12),
    combMat: toon(THREE, colors.comb, colors.comb, 0.2),
    beakMat: toon(THREE, colors.beak, colors.beak, 0.2),
    whiteMat: basic(THREE, colors.white),
    cucumberMat: toon(THREE, palette.obstacle, palette.obstacle, 0.08),
    stripeMat: toon(THREE, colors.cucumberStripe),
    bumpMat: toon(THREE, colors.cucumberBump),
    flowerMat: toon(THREE, colors.flower, colors.flower, 0.4),
    starMat: toon(THREE, colors.star, colors.star, 0.9),
    haloMat: new THREE.MeshBasicMaterial({ color: palette.accent, transparent: true, opacity: 0.25, depthWrite: false }),
    popMat: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
  }
  return kit
}

const blinkAmount = (seconds, phase, period) => Math.max(0, 1 - Math.abs(((seconds + phase) % period) - period / 2) / 0.08)

const createPlayer = (THREE) => {
  const { kobold, ...k } = getKit(THREE)
  const group = new THREE.Group()
  const visual = new THREE.Group()
  const eyes = new THREE.Group()
  const tail = new THREE.Group()
  const phase = characterIndex++ * goldenAngle
  eyes.position.y = 1.08
  const eyeWhites = new THREE.Mesh(kobold.eyes, k.koboldEyeMat)
  const pupils = new THREE.Mesh(kobold.pupils, k.inkMat)
  eyeWhites.position.y = -1.08
  pupils.position.y = -1.08
  eyes.add(eyeWhites, pupils)
  tail.position.set(0, 0.36, 0.28)
  tail.add(new THREE.Mesh(kobold.tail, k.koboldMat))
  visual.add(
    new THREE.Mesh(kobold.body, k.koboldMat),
    new THREE.Mesh(kobold.belly, k.bellyMat),
    new THREE.Mesh(kobold.horns, k.hornMat),
    new THREE.Mesh(kobold.nostrils, k.inkMat),
    eyes,
    tail
  )
  group.add(visual)
  group.userData.animate = (seconds, context = {}) => {
    const moving = context.moving === true
    const stride = seconds * 11 + phase
    visual.position.y = moving ? Math.abs(Math.sin(stride)) * 0.08 : 0
    visual.rotation.z = moving ? Math.sin(stride) * 0.06 : 0
    visual.scale.y = 1 + Math.sin(seconds * 2.4 + phase) * 0.025
    tail.rotation.y = Math.sin(seconds * (moving ? 10 : 4) + phase) * 0.45
    eyes.scale.y = 1 - blinkAmount(seconds, phase, 3.4) * 0.9
  }
  return group
}

const createEnemy = (THREE) => {
  const { chicken, ...k } = getKit(THREE)
  const group = new THREE.Group()
  const visual = new THREE.Group()
  const head = new THREE.Group()
  const wings = sides.map((side) => {
    const wing = new THREE.Group()
    wing.position.set(side * 0.35, 0.6, -0.02)
    wing.add(new THREE.Mesh(chicken.wing, k.chickenMat))
    return wing
  })
  const phase = characterIndex++ * goldenAngle
  const speed = 4 + (characterIndex % 5) * 0.4
  head.position.set(0, 0.62, 0.12)
  head.add(
    new THREE.Mesh(chicken.head, k.chickenMat),
    new THREE.Mesh(chicken.comb, k.combMat),
    new THREE.Mesh(chicken.beak, k.beakMat),
    new THREE.Mesh(chicken.eyes, k.inkMat),
    new THREE.Mesh(chicken.sparkles, k.whiteMat)
  )
  visual.add(new THREE.Mesh(chicken.body, k.chickenMat), new THREE.Mesh(chicken.feet, k.beakMat), head, ...wings)
  group.add(visual)
  group.userData.animate = (seconds) => {
    const beat = seconds * speed + phase
    visual.rotation.z = Math.sin(beat) * 0.09
    visual.position.y = Math.abs(Math.sin(beat)) * 0.04
    head.rotation.x = Math.max(0, Math.sin(beat * 0.5)) ** 6 * 0.6
    const flap = 0.15 + Math.abs(Math.sin(beat * 1.7)) * 0.5
    wings[0].rotation.z = -flap
    wings[1].rotation.z = flap
  }
  return group
}

const createObstacle = (THREE) => {
  const { cucumber, ...k } = getKit(THREE)
  const group = new THREE.Group()
  const visual = new THREE.Group()
  const flower = new THREE.Mesh(cucumber.flower, k.flowerMat)
  const phase = characterIndex++ * goldenAngle
  visual.add(
    new THREE.Mesh(cucumber.body, k.cucumberMat),
    new THREE.Mesh(cucumber.stripes, k.stripeMat),
    new THREE.Mesh(cucumber.bumps, k.bumpMat),
    flower
  )
  group.add(visual)
  group.userData.animate = (seconds) => {
    visual.rotation.z = Math.sin(seconds * 1.3 + phase) * 0.03
    visual.rotation.x = Math.sin(seconds * 1.1 + phase * 1.3) * 0.02
    visual.scale.y = 1 + Math.sin(seconds * 2 + phase) * 0.015
    flower.rotation.y = seconds * 0.8 + phase
  }
  return group
}

const createBullet = (THREE) => {
  const k = getKit(THREE)
  const group = new THREE.Group()
  const visual = new THREE.Group()
  visual.add(new THREE.Mesh(k.star, k.starMat), new THREE.Mesh(k.starHalo, k.haloMat))
  group.add(visual)
  group.userData.animate = (seconds) => {
    visual.rotation.y = seconds * 9
    visual.rotation.z = seconds * 4
  }
  return group
}

const popMotion = (index) => {
  const angle = index * goldenAngle
  const speed = 0.9 + (index % 4) * 0.3
  return { angle, vx: Math.cos(angle) * speed, vy: 1.6 + (index % 3) * 0.4, vz: Math.sin(angle) * speed }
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
      piece.position.set(vx * seconds, 0.6 + vy * seconds - 3.5 * seconds * seconds, vz * seconds)
      piece.rotation.set(Math.sin(seconds * 8 + index) * 0.8, angle + seconds * 3, seconds * (2 + (index % 3)))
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
  name: 'Kobold vs Csirkék',
  palette,
  popDuration,
  createPlayer,
  createEnemy,
  createObstacle,
  createBullet,
  createPop,
}
