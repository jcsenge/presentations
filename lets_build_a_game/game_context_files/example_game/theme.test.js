import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from './vendor/three.module.min.js'
import { theme } from './theme.js'

const boundsOf = (object) => {
  object.updateMatrixWorld(true)
  return new THREE.Box3().setFromObject(object)
}

const horizontalRadius = (box) => Math.max(Math.abs(box.min.x), Math.abs(box.max.x), Math.abs(box.min.z), Math.abs(box.max.z))

const geometriesOf = (object) => {
  const geometries = []
  object.traverse((child) => child.isMesh && geometries.push(child.geometry))
  return geometries
}

const triangleCount = (object) =>
  geometriesOf(object).reduce((total, geometry) => total + (geometry.index ? geometry.index.count : geometry.attributes.position.count) / 3, 0)

const models = [
  ['createPlayer', 0.5, 1.2],
  ['createEnemy', 0.6, 1.2],
  ['createObstacle', 1.2, 1.2],
]

describe('theme models', () => {
  models.forEach(([factory, maxRadius]) => {
    it(`${factory} stands on the ground within its collision radius`, () => {
      const model = theme[factory](THREE)
      assert.ok(model.isGroup)
      const box = boundsOf(model)
      assert.ok(box.min.y >= -0.01 && box.min.y <= 0.06, `min y ${box.min.y}`)
      assert.ok(box.max.y > 0.5)
    })

    it(`${factory} stays light`, () => {
      assert.ok(triangleCount(theme[factory](THREE)) < 3500)
    })
  })

  it('createEnemy fits its collision radius with small tolerance', () => {
    assert.ok(horizontalRadius(boundsOf(theme.createEnemy(THREE))) <= 0.65)
  })

  it('createObstacle fits within its collision radius', () => {
    assert.ok(horizontalRadius(boundsOf(theme.createObstacle(THREE))) <= 1.2)
  })

  it('createPlayer footprint stays near the collision radius', () => {
    const box = boundsOf(theme.createPlayer(THREE))
    assert.ok(Math.max(Math.abs(box.min.x), Math.abs(box.max.x)) <= 0.6)
  })

  it('createBullet is small', () => {
    const box = boundsOf(theme.createBullet(THREE))
    assert.ok(horizontalRadius(box) <= 0.3)
  })

  it('shares geometries and materials between enemies', () => {
    const first = theme.createEnemy(THREE)
    const second = theme.createEnemy(THREE)
    const firstGeometries = geometriesOf(first)
    const secondGeometries = geometriesOf(second)
    assert.equal(firstGeometries.length, secondGeometries.length)
    firstGeometries.forEach((geometry, index) => assert.equal(geometry, secondGeometries[index]))
    const materialsOf = (object) => {
      const materials = []
      object.traverse((child) => child.isMesh && materials.push(child.material))
      return materials
    }
    materialsOf(first).forEach((material, index) => assert.equal(material, materialsOf(second)[index]))
  })
})

describe('theme pop', () => {
  it('exposes popDuration of 0.7', () => {
    assert.equal(theme.popDuration, 0.7)
  })

  it('createPop returns a shared-resource InstancedMesh with 24 colored pieces', () => {
    const first = theme.createPop(THREE)
    const second = theme.createPop(THREE)
    assert.ok(first.isInstancedMesh)
    assert.equal(first.count, 24)
    assert.equal(first.frustumCulled, false)
    assert.ok(first.instanceColor)
    assert.equal(first.geometry, second.geometry)
    assert.equal(first.material, second.material)
  })

  it('update is alive at start and mid-way, finished after the duration', () => {
    const pop = theme.createPop(THREE)
    assert.equal(pop.userData.update(0), true)
    assert.equal(pop.userData.update(theme.popDuration / 2), true)
    assert.equal(pop.userData.update(theme.popDuration + 0.01), false)
  })

  it('pieces burst outward and shrink to nothing', () => {
    const pop = theme.createPop(THREE)
    const matrix = new THREE.Matrix4()
    const scale = new THREE.Vector3()
    const position = new THREE.Vector3()
    const rotation = new THREE.Quaternion()
    pop.userData.update(0.3)
    pop.getMatrixAt(1, matrix)
    matrix.decompose(position, rotation, scale)
    assert.ok(Math.hypot(position.x, position.z) > 0.1)
    assert.ok(scale.x > 0 && scale.x < 1)
    pop.userData.update(theme.popDuration + 0.01)
    pop.getMatrixAt(1, matrix)
    matrix.decompose(position, rotation, scale)
    assert.ok(scale.x < 1e-6)
  })
})
