# Game Context (for AI agents)

Goal: kids vote enemy + obstacle + player character. Build the voted game FAST by copying `example_game/` and swapping only the skin. Reference: `lets_build_a_game/example_game/` and `game.md`. Generated games live in `lets_build_a_game/generated_games/<short_name>/` (sample: `uborkas_jatek`). Public repo: no secrets, keys, emails or personal paths in any file.

## Game in one breath

3D three.js arena shooter. You spawn mid-arena, enemies spawn at the edge and walk at you, you shoot (+10), touch = dead (R restarts). First enemy at t=0, then a spawn tick every 3 s. Every 10 s the wave goes up and each tick spawns double: 1, 2, 4, 8... enemy count capped at 64, enemy speed +5% per wave (base 2.5).

## Fast path (parallel subagents)

1. `cp -r example_game generated_games/<short_name>` (keep `vendor/`, `logic.js`, `logic.test.js`, `main.js`, `index.html`).
2. Spawn 3 subagents at once, each edits ONLY its own function in `theme.js`: `createPlayer`, `createEnemy`, `createObstacle` (plus matching materials in `getKit`).
3. Retheme `palette` (complementary pair: player/bullets vs enemies, obstacles a third accent) and the `<title>` in `index.html`.
4. Inside the copy run `node --test theme.test.js logic.test.js`, then serve with `python3 -m http.server 8010 --bind 127.0.0.1` and open `/index.html`.

Never touch `logic.js` or `main.js` for a re-skin.

## Skin contract (`theme.js`)

`theme = { name, palette, createPlayer(THREE), createEnemy(THREE), createObstacle(THREE), createBullet(THREE), createPop(THREE), popDuration }`

- Each `create*` returns a `THREE.Group` standing on the ground (y=0 base), centered at origin. THREE is passed in, do not import it.
- Player faces -z (head toward -z). Enemy front faces +z (`lookAt` the player is applied in main.js).
- Footprints must match collision circles: player r=0.5, enemy r=0.6, obstacle r=1.2. Bullet is a small glowing sphere (lifted to y=0.8 by main.js).
- `theme.createPop(THREE)` is the kill burst ('pukkanás'): an `InstancedMesh` confetti burst whose `mesh.userData.update(seconds)` returns true while alive; `theme.popDuration` is its length. main.js uses it when an enemy dies and silently skips pops if `createPop` is missing. Re-skins recolor/reshape it but keep this contract.
- Primitives only, no textures, no shadows. Share geometries and materials in a lazy `getKit(THREE)` so 64 enemies stay cheap.
- The game is slimmed down: low segment counts, shared geometries in the kit, cheap materials, tree-shaken three bundle in `vendor/`. Keep it light.
- Quality tricks that worked: vertex `reshape` for lumps and dents, `CapsuleGeometry` and `TubeGeometry` for limbs and tails, emissive materials for the neon look, a face on the enemy so it reads at a glance.

## Files

| File | Role |
|---|---|
| `logic.js` | Pure rules: `createGame(seed)`, `step(state, dt, input)`, `waveSize(wave)`. No three.js, no DOM. |
| `logic.test.js` | `node --test theme.test.js logic.test.js`. Run from inside the game folder. |
| `theme.js` | The only file that changes per vote. |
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

Tests pass, page loads with no console errors besides the favicon, the three voted models are visible and readable at game camera distance, colors are complementary, and difficulty ramps as above.
