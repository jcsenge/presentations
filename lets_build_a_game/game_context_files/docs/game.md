# Let's Build a Game: Spec

Lightweight 3D open-world shooter on three.js. One HTML page, no build step, no network (three.js vendored).

## Loop

- Spawn at the center of an open world (radius 150) with landmarks, scenery, and a minimap.
- Enemies spawn 30 units around you and walk at you. Kill = +10. Touch = Game Over, R restarts.
- Obstacles and world colliders block the player, enemies, and bullets.

## Difficulty

1 enemy at t=0, then a spawn tick every 3 s. Every 10 s the wave rises and each tick spawns `2 ** (wave - 1)`. Max 64 alive; enemy speed 2.5 u/s +5% per wave.

## Controls

| Input | Action |
|---|---|
| W A S D / arrows | Move relative to view |
| Mouse | Look (click for pointer lock) |
| Space | Shoot (hold to auto-fire) |
| R | Restart after death |

## Numbers

| Name | Value |
|---|---|
| World radius / spawn ring | 150 / 30 |
| Player radius / speed | 0.5 / 8 |
| Enemy radius | 0.6 |
| Bullet speed / lifetime / cooldown | 30 / 1.5 s / 0.2 s |
| Obstacles | 48 seeded, radius 1.2, between radius 4 and 145 |
| Yaw 0 / `moveZ -1` | faces -z / forward |

## Architecture (`example_game/`)

| File | Role |
|---|---|
| `logic.js` | Pure rules, no three.js or DOM. `createGame(seed = 1, colliders = [])`, `step(state, dt, input)`, `waveSize(wave)`. |
| `logic.test.js`, `theme.test.js` | Run inside the folder: `node --test theme.test.js logic.test.js`. |
| `theme.js` | Swappable skin: player, enemy, obstacle, bullet, confetti pop, animations. |
| `world.js` | Scenery, landmarks, sky, ambient motion, colliders. |
| `main.js` | Scene, follow camera, minimap, input, render loop. Syncs meshes to state by id. |
| `index.html` | Canvas, HUD, overlays, import map to `./vendor/three.module.min.js`. |

`input = { moveX, moveZ, yaw, shoot }`; `state = { status, elapsed, wave, score, player, enemies, bullets, obstacles, colliders }`.

## Reference theme

Neon synthwave: cyan cat (`#00f0ff`) vs red-orange hopping tomatoes (`#ff3b1f`), magenta pillows (`#c026ff`), violet night (`#0b0620`). Replace per vote.

## Acceptance

- Logic tests pass: waves, spawn ticks, kills, death, obstacle and collider blocking, world clamp, spawn ring, determinism.
- Page loads from a static server with no console errors; movement, shooting, death, and restart work.
