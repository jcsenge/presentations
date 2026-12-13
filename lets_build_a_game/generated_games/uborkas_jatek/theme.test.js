import { it } from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from './vendor/three.module.min.js'
import { theme } from './theme.js'

const vertices = (group) => {
  group.updateMatrixWorld(true)
  const result = []
  group.traverse((mesh) => {
    if (!mesh.isMesh) return
    const positions = mesh.geometry.attributes.position
    for (let index = 0; index < positions.count; index++) {
      result.push(new THREE.Vector3().fromBufferAttribute(positions, index).applyMatrix4(mesh.matrixWorld))
    }
  })
  return result
}

for (const [factory, radius] of [['createPlayer', 0.5], ['createEnemy', 0.6], ['createObstacle', 1.2]]) {
  it(`${factory} stands on the ground within its collision footprint`, () => {
    const group = theme[factory](THREE)
    assert.ok(group.isGroup)
    const points = vertices(group)
    assert.ok(points.length > 0)
    const lowest = Math.min(...points.map((point) => point.y))
    assert.ok(lowest >= -0.01 && lowest <= 0.06, `ground height: ${lowest}`)
    for (const point of points) {
      assert.ok(Math.hypot(point.x, point.z) <= radius + 0.01, `${factory} exceeds radius ${radius}`)
    }
  })
}

it('star projectiles stay small enough to aim between obstacles', () => {
  const bullet = theme.createBullet(THREE)
  assert.ok(bullet.isGroup)
  assert.ok(vertices(bullet).every((point) => point.length() <= 0.3))
})

it('removing an enemy creates temporary colorful confetti and releases its buffers', (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] })
  const scene = new THREE.Scene()
  const enemy = theme.createEnemy(THREE)
  enemy.position.set(2, 0, 3)
  scene.add(enemy)
  scene.remove(enemy)
  assert.equal(scene.children.length, 1)
  const burst = scene.children[0]
  assert.ok(burst.isInstancedMesh)
  assert.ok(burst.instanceColor)
  assert.deepEqual(burst.position.toArray(), [2, 0.8, 3])
  let disposed = false
  burst.addEventListener('dispose', () => { disposed = true })
  context.mock.timers.tick(800)
  assert.equal(scene.children.length, 0)
  assert.equal(disposed, true)
})
