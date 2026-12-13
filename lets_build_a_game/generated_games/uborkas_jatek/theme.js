const palette = {
  background: '#173c58',
  fog: '#173c58',
  grid1: '#66b4be',
  grid2: '#36617e',
  accent: '#ffd56a',
  enemy: '#79d942',
  obstacle: '#b8a0ed',
}

let kit = null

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

const cucumberBody = (THREE) =>
  reshape(THREE, new THREE.CapsuleGeometry(0.31, 0.82, 8, 40), (vertex) => {
    const angle = Math.atan2(vertex.z, vertex.x)
    const bumps = 1 + 0.05 * Math.cos(8 * angle) + 0.012 * Math.sin(vertex.y * 44)
    vertex.set(vertex.x * bumps, vertex.y, vertex.z * bumps)
  })

const cucumberSmile = (THREE) => {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.105, 0.82, 0.32),
    new THREE.Vector3(-0.055, 0.77, 0.34),
    new THREE.Vector3(0, 0.76, 0.35),
    new THREE.Vector3(0.055, 0.77, 0.34),
    new THREE.Vector3(0.105, 0.82, 0.32),
  ])
  return new THREE.TubeGeometry(curve, 24, 0.018, 8, false)
}

const tailCurve = (THREE) =>
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.42, 0.27),
    new THREE.Vector3(0, 0.47, 0.34),
    new THREE.Vector3(0, 0.57, 0.4),
    new THREE.Vector3(0, 0.68, 0.37),
    new THREE.Vector3(0, 0.72, 0.31),
  ])

const getKit = (THREE) => {
  if (kit) return kit
  kit = {
    dogBody: new THREE.SphereGeometry(1, 36, 26),
    dogHead: new THREE.SphereGeometry(0.245, 36, 26),
    dogEar: new THREE.SphereGeometry(1, 24, 18),
    dogMuzzle: new THREE.SphereGeometry(1, 24, 18),
    dogLeg: new THREE.CapsuleGeometry(0.06, 0.12, 6, 14),
    dogPaw: new THREE.SphereGeometry(1, 18, 14),
    dogTail: new THREE.TubeGeometry(tailCurve(THREE), 40, 0.035, 12),
    dogTailTip: new THREE.SphereGeometry(0.045, 16, 12),
    dogEye: new THREE.SphereGeometry(0.043, 20, 14),
    dogPupil: new THREE.SphereGeometry(0.025, 16, 12),
    dogNose: new THREE.SphereGeometry(0.045, 18, 14),
    collar: new THREE.TorusGeometry(0.2, 0.03, 10, 36),
    dogTag: new THREE.SphereGeometry(0.045, 16, 12),
    cucumber: cucumberBody(THREE),
    cucumberStripe: new THREE.CapsuleGeometry(0.009, 0.56, 4, 8),
    cucumberEye: new THREE.SphereGeometry(0.115, 24, 16),
    cucumberPupil: new THREE.SphereGeometry(0.048, 16, 12),
    cucumberGlint: new THREE.SphereGeometry(0.022, 12, 8),
    cucumberSmile: cucumberSmile(THREE),
    mountain: new THREE.ConeGeometry(0.86, 2.2, 7, 3),
    mountainSnow: new THREE.ConeGeometry(0.39, 0.74, 7, 1),
    foothill: new THREE.ConeGeometry(0.41, 1.18, 6, 2),
    foothillSnow: new THREE.ConeGeometry(0.2, 0.44, 6, 1),
    bullet: starGeometry(THREE),
    bulletHalo: new THREE.SphereGeometry(0.26, 20, 14),
    fur: new THREE.MeshStandardMaterial({ color: '#e8a33a', roughness: 0.72 }),
    muzzleMat: new THREE.MeshStandardMaterial({ color: '#f5d2a0', roughness: 0.78 }),
    earMat: new THREE.MeshStandardMaterial({ color: '#70412c', roughness: 0.8 }),
    dogEyeWhite: new THREE.MeshBasicMaterial({ color: '#fff7e8' }),
    dogPupilMat: new THREE.MeshBasicMaterial({ color: '#27170f' }),
    dogNoseMat: new THREE.MeshStandardMaterial({ color: '#30201c', roughness: 0.35 }),
    collarMat: new THREE.MeshStandardMaterial({ color: '#08b9b2', roughness: 0.38, metalness: 0.12 }),
    dogTagMat: new THREE.MeshStandardMaterial({ color: '#8ff8e6', metalness: 0.35, roughness: 0.28 }),
    cucumberMat: new THREE.MeshPhysicalMaterial({
      color: '#42c653',
      emissive: '#123d18',
      emissiveIntensity: 0.16,
      roughness: 0.45,
      clearcoat: 0.5,
      clearcoatRoughness: 0.28,
    }),
    cucumberStripeMat: new THREE.MeshStandardMaterial({ color: '#8be766', roughness: 0.55 }),
    cucumberEyeMat: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    cucumberPupilMat: new THREE.MeshBasicMaterial({ color: '#123b25' }),
    cucumberMouthMat: new THREE.MeshBasicMaterial({ color: '#123b25' }),
    mountainMat: new THREE.MeshStandardMaterial({ color: palette.obstacle, roughness: 0.85, flatShading: true }),
    foothillMat: new THREE.MeshStandardMaterial({ color: '#8f60d9', roughness: 0.88, flatShading: true }),
    snowMat: new THREE.MeshStandardMaterial({ color: '#fff8f0', roughness: 0.82, flatShading: true }),
    bulletMat: new THREE.MeshBasicMaterial({ color: '#ffe584' }),
    haloMat: new THREE.MeshBasicMaterial({ color: palette.accent, transparent: true, opacity: 0.35 }),
    confetti: new THREE.BoxGeometry(0.075, 0.12, 0.025),
    confettiMat: new THREE.MeshBasicMaterial(),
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

const createDogEar = (k, THREE, side) => {
  const ear = place(rotated(new THREE.Mesh(k.dogEar, k.earMat), 0, 0, -side * 0.2), side * 0.2, 0.62, -0.12)
  ear.scale.set(0.09, 0.18, 0.07)
  return ear
}

const createDogEye = (k, THREE, side) => {
  const eye = new THREE.Group()
  eye.add(new THREE.Mesh(k.dogEye, k.dogEyeWhite))
  eye.add(place(new THREE.Mesh(k.dogPupil, k.dogPupilMat), 0, -0.004, -0.035))
  eye.position.set(side * 0.09, 0.72, -0.36)
  return eye
}

const createDogLeg = (k, THREE, x, z) => {
  const leg = new THREE.Group()
  leg.add(place(new THREE.Mesh(k.dogLeg, k.fur), 0, 0.15, 0))
  leg.add(place(new THREE.Mesh(k.dogPaw, k.fur), 0, 0.07, -0.025))
  leg.children[leg.children.length - 1].scale.set(0.09, 0.055, 0.105)
  leg.position.set(x, 0, z)
  return leg
}

const createPlayer = (THREE) => {
  const k = getKit(THREE)
  const dog = new THREE.Group()
  dog.add(place(new THREE.Mesh(k.dogBody, k.fur), 0, 0.34, 0.02))
  dog.children[dog.children.length - 1].scale.set(0.26, 0.3, 0.34)
  dog.add(place(new THREE.Mesh(k.dogHead, k.fur), 0, 0.68, -0.14))
  dog.add(createDogEar(k, THREE, -1), createDogEar(k, THREE, 1))
  dog.add(createDogEye(k, THREE, -1), createDogEye(k, THREE, 1))
  ;[-1, 1].forEach((side) => {
    const muzzle = place(new THREE.Mesh(k.dogMuzzle, k.muzzleMat), side * 0.065, 0.56, -0.35)
    muzzle.scale.set(0.08, 0.06, 0.075)
    dog.add(muzzle)
  })
  dog.add(place(new THREE.Mesh(k.dogNose, k.dogNoseMat), 0, 0.62, -0.445))
  dog.add(place(rotated(new THREE.Mesh(k.collar, k.collarMat), Math.PI / 2), 0, 0.51, -0.13))
  dog.add(place(new THREE.Mesh(k.dogTag, k.dogTagMat), 0, 0.4, -0.285))
  dog.add(createDogLeg(k, THREE, -0.16, -0.19), createDogLeg(k, THREE, 0.16, -0.19))
  dog.add(createDogLeg(k, THREE, -0.16, 0.23), createDogLeg(k, THREE, 0.16, 0.23))
  dog.add(new THREE.Mesh(k.dogTail, k.fur))
  dog.add(place(new THREE.Mesh(k.dogTailTip, k.muzzleMat), 0, 0.72, 0.31))
  return dog
}

const createCucumberEye = (k, THREE, side) => {
  const eye = new THREE.Group()
  eye.add(new THREE.Mesh(k.cucumberEye, k.cucumberEyeMat))
  eye.add(place(new THREE.Mesh(k.cucumberPupil, k.cucumberPupilMat), 0, 0, 0.09))
  eye.add(place(new THREE.Mesh(k.cucumberGlint, k.cucumberEyeMat), -0.035, 0.04, 0.12))
  eye.position.set(side * 0.13, 1.05, 0.29)
  return eye
}

const createCucumberFace = (k, THREE) => {
  const face = new THREE.Group()
  face.add(createCucumberEye(k, THREE, -1), createCucumberEye(k, THREE, 1))
  face.add(new THREE.Mesh(k.cucumberSmile, k.cucumberMouthMat))
  return face
}

const createEnemy = (THREE) => {
  const k = getKit(THREE)
  const cucumber = new THREE.Group()
  cucumber.add(place(new THREE.Mesh(k.cucumber, k.cucumberMat), 0, 0.75, 0))
  ;[-0.2, -0.1, 0, 0.1, 0.2].forEach((x) => {
    const z = Math.sqrt(0.31 ** 2 - x ** 2) + 0.012
    cucumber.add(place(new THREE.Mesh(k.cucumberStripe, k.cucumberStripeMat), x, 0.75, z))
  })
  cucumber.add(createCucumberFace(k, THREE))
  return cucumber
}

const createObstacle = (THREE) => {
  const k = getKit(THREE)
  const mountain = new THREE.Group()
  mountain.add(place(new THREE.Mesh(k.mountain, k.mountainMat), -0.14, 1.1, -0.15))
  mountain.add(place(new THREE.Mesh(k.mountainSnow, k.snowMat), -0.14, 1.83, -0.15))
  mountain.add(place(new THREE.Mesh(k.foothill, k.foothillMat), 0.38, 0.59, 0.32))
  mountain.add(place(new THREE.Mesh(k.foothillSnow, k.snowMat), 0.38, 0.96, 0.32))
  return mountain
}

const starGeometry = (THREE) => {
  const shape = new THREE.Shape()
  Array.from({ length: 10 }, (_, index) => {
    const angle = Math.PI / 2 + index * Math.PI / 5
    const radius = index % 2 === 0 ? 0.25 : 0.11
    const x = Math.cos(angle) * radius
    const y = Math.sin(angle) * radius
    if (index === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  })
  shape.closePath()
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.045, bevelEnabled: false })
  geometry.center()
  return geometry
}

const createConfetti = (THREE, scene, position) => {
  const k = getKit(THREE)
  const colors = ['#ffd56a', '#ff87b4', '#79d942', '#b8a0ed', '#7ce4ee']
  const burst = new THREE.InstancedMesh(k.confetti, k.confettiMat, 20)
  const piece = new THREE.Object3D()
  const started = performance.now()
  burst.position.copy(position)
  burst.position.y += 0.8
  burst.frustumCulled = false
  const animate = () => {
    const elapsed = (performance.now() - started) / 1000
    for (let index = 0; index < burst.count; index++) {
      const angle = index * 2.39996
      const speed = 0.7 + (index % 4) * 0.25
      piece.position.set(
        Math.cos(angle) * speed * elapsed,
        (1.5 + (index % 3) * 0.35) * elapsed - 3 * elapsed * elapsed,
        Math.sin(angle) * speed * elapsed
      )
      piece.rotation.set(elapsed * (index + 1), angle + elapsed * 4, elapsed * 3)
      piece.scale.setScalar(Math.max(0, 1 - elapsed / 0.7))
      piece.updateMatrix()
      burst.setMatrixAt(index, piece.matrix)
    }
    burst.instanceMatrix.needsUpdate = true
  }
  for (let index = 0; index < burst.count; index++) {
    burst.setColorAt(index, new THREE.Color(colors[index % colors.length]))
  }
  animate()
  burst.onBeforeRender = animate
  scene.add(burst)
  const timer = setTimeout(() => {
    scene.remove(burst)
    burst.dispose()
  }, 750)
  timer.unref?.()
  return burst
}

const withConfetti = (THREE, enemy) => {
  let scene = null
  enemy.addEventListener('added', () => {
    scene = enemy.parent
  })
  enemy.addEventListener('removed', () => {
    if (scene?.isScene) createConfetti(THREE, scene, enemy.position)
    scene = null
  })
  return enemy
}

const createBullet = (THREE) => {
  const k = getKit(THREE)
  const bullet = new THREE.Group()
  const star = new THREE.Mesh(k.bullet, k.bulletMat)
  star.onBeforeRender = (_renderer, _scene, camera) => {
    star.quaternion.copy(camera.quaternion)
    star.updateMatrixWorld()
  }
  bullet.add(star)
  bullet.add(new THREE.Mesh(k.bulletHalo, k.haloMat))
  return bullet
}

export const theme = {
  name: 'Puppy vs Cucumbers: Mountain Playground',
  palette,
  createPlayer,
  createEnemy: (THREE) => withConfetti(THREE, createEnemy(THREE)),
  createObstacle,
  createBullet,
}

if (typeof document !== 'undefined') document.title = theme.name
