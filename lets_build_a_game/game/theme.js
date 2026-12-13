const palette = {
  background: '#0b0620',
  fog: '#0b0620',
  grid1: '#00f0ff',
  grid2: '#2a1670',
  accent: '#00f0ff',
  enemy: '#ff3b1f',
  obstacle: '#c026ff',
}

let kit = null

const glow = (THREE, color, intensity, base, roughness = 0.5) =>
  new THREE.MeshStandardMaterial({
    color: base,
    emissive: color,
    emissiveIntensity: intensity,
    roughness,
    metalness: 0.15,
  })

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
  reshape(THREE, new THREE.SphereGeometry(0.6, 40, 28), (v) => {
    const ny = v.y / 0.6
    const lobe = 1 + 0.035 * Math.cos(5 * Math.atan2(v.z, v.x)) * (1 - ny * ny)
    const dent = ny > 0.75 ? 0.1 * ((ny - 0.75) / 0.25) ** 2 : 0
    v.set(v.x * lobe, v.y * 0.9 - dent, v.z * lobe)
  })

const pillowBody = (THREE) =>
  reshape(THREE, new THREE.SphereGeometry(1, 56, 32), (v) => {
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

const getKit = (THREE) => {
  if (kit) return kit
  kit = {
    catBody: new THREE.CapsuleGeometry(0.28, 0.5, 8, 28),
    catStripe: new THREE.TorusGeometry(0.285, 0.022, 10, 40),
    catHead: new THREE.SphereGeometry(0.3, 36, 26),
    catEar: new THREE.ConeGeometry(0.12, 0.28, 24),
    catInnerEar: new THREE.ConeGeometry(0.07, 0.18, 24),
    catLeg: new THREE.CapsuleGeometry(0.075, 0.26, 6, 14),
    catPaw: new THREE.SphereGeometry(0.095, 16, 12),
    catTail: new THREE.TubeGeometry(tailCurve(THREE), 40, 0.05, 12),
    catTailTip: new THREE.SphereGeometry(0.065, 16, 12),
    catEye: new THREE.SphereGeometry(0.06, 20, 14),
    catPupil: new THREE.SphereGeometry(0.06, 16, 12),
    catNose: new THREE.SphereGeometry(0.035, 14, 10),
    whisker: new THREE.CylinderGeometry(0.005, 0.003, 0.4, 6),
    collar: new THREE.TorusGeometry(0.2, 0.03, 10, 36),
    tomato: tomatoBody(THREE),
    stem: new THREE.CylinderGeometry(0.03, 0.045, 0.2, 14),
    leaf: new THREE.ConeGeometry(0.1, 0.36, 8),
    tomatoEye: new THREE.SphereGeometry(0.09, 20, 14),
    tomatoPupil: new THREE.SphereGeometry(0.045, 14, 10),
    brow: new THREE.BoxGeometry(0.2, 0.045, 0.03),
    pillow: pillowBody(THREE),
    piping: new THREE.TorusGeometry(1.12, 0.055, 14, 64),
    button: new THREE.SphereGeometry(0.1, 20, 14),
    bullet: new THREE.SphereGeometry(0.12, 20, 14),
    bulletHalo: new THREE.SphereGeometry(0.26, 20, 14),
    fur: glow(THREE, palette.accent, 0.3, '#0b2335', 0.7),
    furStripe: glow(THREE, palette.accent, 2, '#0a3b45', 0.4),
    neonCat: glow(THREE, palette.accent, 1.6, '#0f3a46', 0.4),
    innerEar: glow(THREE, '#ff5ec8', 1.4, '#401030', 0.6),
    eyeWhite: new THREE.MeshBasicMaterial({ color: '#fff36b' }),
    pupil: new THREE.MeshBasicMaterial({ color: '#0b0620' }),
    nose: glow(THREE, '#ff5ec8', 1.2, '#401030', 0.4),
    whiskerMat: new THREE.MeshBasicMaterial({ color: palette.accent }),
    collarMat: glow(THREE, '#ff5ec8', 2, '#401030', 0.4),
    tomatoMat: new THREE.MeshPhysicalMaterial({
      color: '#4a0a02',
      emissive: palette.enemy,
      emissiveIntensity: 0.75,
      roughness: 0.35,
      clearcoat: 1,
      clearcoatRoughness: 0.15,
    }),
    leafMat: glow(THREE, '#39ff14', 1.1, '#073a07', 0.6),
    eyeMat: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    pupilMat: new THREE.MeshBasicMaterial({ color: '#150400' }),
    browMat: new THREE.MeshBasicMaterial({ color: '#150400' }),
    pillowMat: glow(THREE, palette.obstacle, 0.55, '#2a0a3a', 0.9),
    pipingMat: glow(THREE, '#f0a8ff', 1.4, '#401050', 0.5),
    buttonMat: glow(THREE, '#ff5ec8', 1.6, '#401030', 0.4),
    bulletMat: new THREE.MeshBasicMaterial({ color: '#c8ffff' }),
    haloMat: new THREE.MeshBasicMaterial({ color: palette.accent, transparent: true, opacity: 0.35 }),
  }
  return kit
}

const place = (mesh, x, y, z) => {
  mesh.position.set(x, y, z)
  return mesh
}

const rotated = (mesh, x = 0, y = 0, z = 0) => {
  mesh.rotation.set(x, y, z)
  return mesh
}

const createEar = (k, THREE, side) => {
  const ear = new THREE.Group()
  ear.add(new THREE.Mesh(k.catEar, k.neonCat))
  ear.add(place(new THREE.Mesh(k.catInnerEar, k.innerEar), 0, -0.03, 0.05))
  ear.position.set(side * 0.17, 1.37, -0.56)
  ear.rotation.z = -side * 0.25
  return ear
}

const createEye = (k, THREE, side) => {
  const eye = new THREE.Group()
  eye.add(new THREE.Mesh(k.catEye, k.eyeWhite))
  const pupil = place(new THREE.Mesh(k.catPupil, k.pupil), 0, 0, -0.03)
  pupil.scale.set(0.3, 0.9, 0.35)
  eye.add(pupil)
  eye.position.set(side * 0.13, 1.1, -0.8)
  return eye
}

const createWhiskers = (k, THREE, side) =>
  [-0.12, 0, 0.12].map((tilt) =>
    place(rotated(new THREE.Mesh(k.whisker, k.whiskerMat), 0, 0, Math.PI / 2 + tilt * side), side * 0.34, 1.0 + tilt * 0.4, -0.78)
  )

const createLeg = (k, THREE, x, z) => {
  const leg = new THREE.Group()
  leg.add(place(new THREE.Mesh(k.catLeg, k.fur), 0, 0.26, 0))
  leg.add(place(new THREE.Mesh(k.catPaw, k.neonCat), 0, 0.08, -0.02))
  leg.position.set(x, 0, z)
  return leg
}

const createPlayer = (THREE) => {
  const k = getKit(THREE)
  const cat = new THREE.Group()
  cat.add(place(rotated(new THREE.Mesh(k.catBody, k.fur), Math.PI / 2), 0, 0.62, 0.1))
  ;[-0.15, 0.15, 0.4].forEach((z) => cat.add(place(new THREE.Mesh(k.catStripe, k.furStripe), 0, 0.62, z)))
  cat.add(place(new THREE.Mesh(k.catHead, k.neonCat), 0, 1.07, -0.55))
  cat.children[cat.children.length - 1].scale.set(1.15, 0.9, 1)
  cat.add(createEar(k, THREE, -1), createEar(k, THREE, 1))
  cat.add(createEye(k, THREE, -1), createEye(k, THREE, 1))
  cat.add(place(new THREE.Mesh(k.catNose, k.nose), 0, 1.0, -0.84))
  cat.add(...createWhiskers(k, THREE, -1), ...createWhiskers(k, THREE, 1))
  cat.add(place(rotated(new THREE.Mesh(k.collar, k.collarMat), 1.15), 0, 0.85, -0.4))
  cat.add(createLeg(k, THREE, -0.17, -0.2), createLeg(k, THREE, 0.17, -0.2))
  cat.add(createLeg(k, THREE, -0.17, 0.42), createLeg(k, THREE, 0.17, 0.42))
  cat.add(new THREE.Mesh(k.catTail, k.neonCat))
  cat.add(place(new THREE.Mesh(k.catTailTip, k.furStripe), 0, 1.55, 0.98))
  return cat
}

const createLeaf = (k, THREE, index) => {
  const leaf = new THREE.Mesh(k.leaf, k.leafMat)
  leaf.scale.set(1, 1, 0.3)
  leaf.rotation.z = -Math.PI / 2 - 0.45
  leaf.position.set(0.15, 0, 0)
  const holder = new THREE.Group()
  holder.add(leaf)
  holder.rotation.y = (index * Math.PI * 2) / 5
  holder.position.y = 1.0
  return holder
}

const createTomatoFace = (k, THREE, side) => {
  const face = new THREE.Group()
  face.add(new THREE.Mesh(k.tomatoEye, k.eyeMat))
  face.add(place(new THREE.Mesh(k.tomatoPupil, k.pupilMat), 0, 0, 0.065))
  const brow = place(rotated(new THREE.Mesh(k.brow, k.browMat), 0, 0, side * 0.5), 0, 0.14, 0.05)
  face.add(brow)
  face.position.set(side * 0.2, 0.68, 0.48)
  face.rotation.y = side * 0.25
  return face
}

const createEnemy = (THREE) => {
  const k = getKit(THREE)
  const tomato = new THREE.Group()
  tomato.add(place(new THREE.Mesh(k.tomato, k.tomatoMat), 0, 0.54, 0))
  tomato.add(place(new THREE.Mesh(k.stem, k.leafMat), 0, 1.04, 0))
  ;[0, 1, 2, 3, 4].forEach((i) => tomato.add(createLeaf(k, THREE, i)))
  tomato.add(createTomatoFace(k, THREE, -1), createTomatoFace(k, THREE, 1))
  return tomato
}

const createObstacle = (THREE) => {
  const k = getKit(THREE)
  const pillow = new THREE.Group()
  pillow.add(place(new THREE.Mesh(k.pillow, k.pillowMat), 0, 0.5, 0))
  pillow.add(place(rotated(new THREE.Mesh(k.piping, k.pipingMat), Math.PI / 2), 0, 0.5, 0))
  pillow.add(place(new THREE.Mesh(k.button, k.buttonMat), 0, 0.88, 0))
  return pillow
}

const createBullet = (THREE) => {
  const k = getKit(THREE)
  const bullet = new THREE.Group()
  bullet.add(new THREE.Mesh(k.bullet, k.bulletMat))
  bullet.add(new THREE.Mesh(k.bulletHalo, k.haloMat))
  return bullet
}

export const theme = {
  name: 'Cyber Cat vs Tomatoes',
  palette,
  createPlayer,
  createEnemy,
  createObstacle,
  createBullet,
}
