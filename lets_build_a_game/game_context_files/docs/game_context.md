# Game Context (for AI agents)

Goal: kids vote enemy + obstacle + player character. Build a lively, visually composed game FAST using the tested gameplay foundation. Reference: `../example_game/` and `game.md`, relative to this document. Use the fresh output directory specified by the session prompt. Public repo: no secrets, keys, emails or personal paths in any file.

## Game in one breath

3D three.js arena shooter. You spawn mid-arena, enemies spawn at the edge and walk at you, you shoot (+10), touch = dead (R restarts). First enemy at t=0, then a spawn tick every 3 s. Every 10 s the wave goes up and each tick spawns double: 1, 2, 4, 8... enemy count capped at 64, enemy speed +5% per wave (base 2.5).

## Fast path (one-shot build)

1. Copy the reference into a fresh output directory; retain the bundled `vendor/` and existing tests.
2. Build the voted characters and the session prompt's environment, using the existing gameplay without rewriting it.
3. Coordinate the palette, camera composition, lightweight animation, action feedback, and HUD. Presentation edits may span `theme.js`, `main.js`, and `index.html`.
4. Inside the copy run `node --test theme.test.js logic.test.js`, then serve with `python3 -m http.server 8010 --bind 127.0.0.1` and open `/index.html`.

Keep `logic.js`, controls, and collision footprints unchanged. The starter's bare arena and neon palette are examples, not visual requirements. Extend the visible world with scenery beyond the playable boundary rather than enlarging the game map or adding new mechanics.

## Required polish: alive, lightweight, fast

- The whole live build has a hard 10-minute budget, including tests and browser verification. Start verification by minute 8; after that, fix blockers only. Prioritize world composition, readable characters, visible motion, and feedback over optional props/NPCs.
- Frame the starting view with a landmark, clustered foliage, a clear playable middle ground, and distant scenery. Keep solid-looking decorative props out of movement and spawn lanes; avoid flat, empty space and uniform random scattering.
- Mandatory minimum: gently bob/breathe the player, bob/wobble enemies with different phases, sway some foliage, and animate a small capped set of ambient particles. Use small sine-wave transforms; no animation library, physics, rigs, or downloaded assets. Keep ambient presentation alive before gameplay starts.
- Put animated shapes inside a visual child group. Animate that group, never the root used for world position, facing, or collisions. Keep movement subtle and the characters readable at game-camera distance.
- Reuse an existing animation hook if present. Otherwise give animated roots an optional `mesh.userData.animate(elapsedSeconds)` callback and invoke it after `syncScene()` for animated characters and scenery. Use a shared presentation clock in seconds and a fixed per-instance phase; do not accumulate offsets or allocate objects each frame. Keep world setup restart-safe: no duplicated scenery, particles, or animation registrations.
- Pick one cohesive, high-contrast palette. Reuse emissive materials, existing halos, and the confetti burst for glow and feedback; no post-processing bloom, real-time shadows, or extra lights. Share geometries/materials; animate transforms rather than shared materials.
- Keep hit confetti, spin projectile visuals, and briefly pop the score display when it increases. Add personality with tail wagging and subtle cloud motion; optional decorative NPCs can hop in place without pathfinding, dialogue, or collisions. If an effect takes too long, simplify it rather than shipping a static world.

## Skin contract (`theme.js`)

`theme = { name, palette, createPlayer(THREE), createEnemy(THREE), createObstacle(THREE), createBullet(THREE), createPop(THREE), popDuration }`

- Each `create*` returns a `THREE.Group` standing on the ground (y=0 base), centered at origin. THREE is passed in, do not import it.
- Player faces -z (head toward -z). Enemy front faces +z (`lookAt` the player is applied in main.js).
- Footprints must match collision circles: player r=0.5, enemy r=0.6, obstacle r=1.2. Bullet visuals may become small glowing stars (lifted to y=0.8 by main.js); keep projectile gameplay unchanged.
- `theme.createPop(THREE)` is the kill burst ('pukkanás'): an `InstancedMesh` confetti burst whose `mesh.userData.update(seconds)` returns true while alive; `theme.popDuration` is its length. main.js uses it when an enemy dies and silently skips pops if `createPop` is missing. Re-skins recolor/reshape it but keep this contract.
- Primitives only, no textures, no shadows. Share geometries and materials in a lazy `getKit(THREE)` so 64 enemies stay cheap.
- The game is slimmed down: low segment counts, shared geometries in the kit, cheap materials, tree-shaken three bundle in `vendor/`. Keep it light.
- Quality tricks that worked: vertex `reshape` for lumps and dents, `CapsuleGeometry` and `TubeGeometry` for limbs and tails, emissive materials for the neon look, a face on the enemy so it reads at a glance.

## Files

| File | Role |
|---|---|
| `logic.js` | Pure rules: `createGame(seed)`, `step(state, dt, input)`, `waveSize(wave)`. No three.js, no DOM. |
| `logic.test.js` | `node --test theme.test.js logic.test.js`. Run from inside the game folder. |
| `theme.js` | Voted models, coordinated palette, and lightweight animation callbacks. |
| `main.js` | Scene, third-person camera, input, render loop. Syncs meshes to state by id. |
| `index.html` | Canvas, HUD, "Click to play" and Game Over overlays, import map to `./vendor/three.min.js`. |
| `vendor/three.min.js` | three.js r160, vendored so it runs offline. |

## Constants worth knowing

Arena radius 30, player speed 8, bullet speed 30 and lifetime 1.5 s, fire cooldown 0.2 s, 8 seeded obstacles, yaw 0 faces -z, `moveZ -1` is forward.

## Gotchas

- Pointer lock needs a real click, so scripted browser tests cannot start a round. Hide the `#play` overlay to inspect the scene.
- `node --test .` fails here; name the files: `node --test theme.test.js logic.test.js`.
- The `/favicon.ico` 404 is harmless.
- Keep code comment-free and immutable (logic returns new state, never mutates).
- Vote ideas map cleanly: any creature or object works as long as it fits the circle footprints above.

## Done when

Tests pass, page loads with no console errors besides the favicon, the three voted models are readable at game-camera distance, scenery has depth and landmarks, character/environment animations are visible, hits give clear feedback, and difficulty ramps as above. Observe animation over several seconds in the browser; a still screenshot alone cannot verify motion. Check restart for duplicated scenery and report any interaction checks blocked by the browser tooling.
