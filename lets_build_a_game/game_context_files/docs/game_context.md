# Game Context (for AI agents)

Kids vote enemy, obstacle, and player. Reuse the tested gameplay in `../example_game/`; rebuild the visuals per vote. Rules and numbers live in `game.md`.

## Polish checklist (required)

- Frame the start view: landmark, clustered foliage, clear middle ground, distant scenery. Keep props at least 14 units from spawn and out of movement lanes; no uniform random scatter.
- Visible life before play: player breathes/bobs, enemies wobble out of phase, foliage sways, a capped set of ambient particles drifts.
- Feedback: spinning projectiles, confetti on hits, brief score pop. No camera shake, flashing, bloom, real-time shadows, or extra lights.
- Small sine-wave transforms from a shared clock in seconds with a fixed per-instance phase. No animation libraries, physics, rigs, downloads, or per-frame allocations.
- Animate a visual child group, never the root used for position, facing, or collisions. Restart must not duplicate scenery or animation registrations.
- One cohesive high-contrast palette. Share geometries/materials in a lazy kit; animate transforms, not shared materials. If an effect is slow to build, simplify it rather than ship a static world.

## Skin contract (`theme.js`)

`theme = { name, palette, createPlayer, createEnemy, createObstacle, createBullet, createPop, popDuration }`, each `create*(THREE)` returning a `THREE.Group`.

- Ground-standing (y=0 base), centered at origin. THREE is passed in, never imported.
- Player faces -z; enemy front faces +z (main.js applies `lookAt`).
- Footprints match collision radii: player 0.5, enemy 0.6, obstacle 1.2. Bullets are lifted to y=0.8 by main.js.
- Optional `root.userData.animate(seconds, { moving })`, called each frame by main.js.
- `createPop` returns a confetti `InstancedMesh` whose `userData.update(seconds)` returns true while alive; lasts `popDuration`.
- Primitives only, no textures. Low segment counts so 64 enemies stay cheap. Faces make enemies read at a glance.

## World contract (`world.js`)

`buildWorld(THREE, worldRadius)` returns `{ group, animate(seconds), colliders }`. `colliders` is a frozen array of `{ x, z, radius }` for solid props, none within 14 units of origin; main.js passes it to `createGame(seed, colliders)`. No game state.

## Gotchas

- Import map must point to `./vendor/three.module.min.js`; the trimmed `three.min.js` lacks geometries and renders a blank canvas.
- Name test files: `node --test theme.test.js logic.test.js` (`node --test .` fails).
- Port 8010 is often taken; pick a free port.
- Pointer lock starts the round on click; headless Chrome via CDP can click to start it.
- `/favicon.ico` 404 is harmless.
- Logic is immutable: `step` returns new state.

## Done when

Tests pass, no console errors besides favicon, voted models readable at gameplay distance, world has depth and landmarks, motion visible over several seconds, hits give feedback, restart is clean. Report any check you could not run.
