# Let's Build a Game: Spec

Super lightweight 3D arena shooter on [three.js](https://threejs.org/). One HTML page, no build step, no network (three.js vendored).

## Loop

- You spawn in the middle of a round arena.
- Enemies spawn at the arena edge and walk straight at you.
- Shoot them: +10 score per kill.
- An enemy gets too close: you die, Game Over, press R to restart.

## Difficulty

- 1 enemy at t=0, then a spawn tick every 3 s.
- Every 10 s the wave number goes up and each tick spawns double: wave 1 = 1, wave 2 = 2, wave 3 = 4, wave 4 = 8, ...
- Enemy speed grows 5% per wave (base 2.5 u/s).
- Alive enemies are capped at 64.

## Controls

| Input | Action |
|---|---|
| W A S D / arrows | Move (relative to view) |
| Mouse | Look around (pointer lock, click to start) |
| Space | Shoot (hold to auto-fire) |
| R | Restart after death |

## Numbers

| Name | Value |
|---|---|
| Arena radius | 30 |
| Player radius / speed | 0.5 / 8 |
| Enemy radius | 0.6 |
| Death distance (centers) | player + enemy radius |
| Bullet speed / lifetime | 30 / 1.5 s |
| Fire cooldown | 0.2 s |
| Obstacles | 8, fixed seeded positions, radius 1.2, block player, bullets and enemies |
| Spawn interval | 3 s |
| Wave interval | 10 s |

## Architecture

```
lets_build_a_game/game_context_files/
  docs/game.md         this spec
  example_game/
    index.html         canvas, HUD, import map, loads main.js
    main.js            three.js scene, input, render loop (no rules here)
    logic.js           pure rules, no three.js, no DOM
    theme.js           swappable skin: enemy, player, obstacle, palette
    logic.test.js      node --test theme.test.js logic.test.js (inside example_game/)
    vendor/three.min.js
```

### logic.js (pure, immutable)

- `createGame(seed = 1)` returns `state`.
- `step(state, dt, input)` returns a new `state`.
- `waveSize(wave)` returns `2 ** (wave - 1)`.
- `input = { moveX, moveZ, yaw, shoot }`. moveX/moveZ in -1..1 (right / back), yaw in radians.
- `state = { status: 'playing' | 'dead', elapsed, wave, score, player: {x, z, yaw, cooldown}, enemies: [{id, x, z}], bullets: [{id, x, z, dx, dz, ttl}], obstacles: [{x, z}] }`.
- Facing direction at yaw 0 is -z.

### theme.js (interchangeable)

Exports `theme = { name, palette, createPlayer(THREE), createEnemy(THREE), createObstacle(THREE), createBullet(THREE) }`. Each `create*` returns a `THREE.Object3D` centered on the ground at the origin. Character models belong here; the live build may also improve the scene, animation runner, and HUD in `main.js` and `index.html` while preserving gameplay.

## Reference theme (replace according to the session's visual brief)

| Role | Skin |
|---|---|
| Player | Cat (box body, head, ears, tail) |
| Enemy | Tomato (red sphere, green leaf top) |
| Obstacle | Pillow (flattened rounded box) |
| Vibe | Cyberpunk: dark violet background, neon grid floor, bloom-like emissive glow (no post-processing) |
| Palette | Complementary pair: cyan `#00f0ff` (cat, grid, bullets) vs red-orange `#ff3b1f` (tomatoes); pillows magenta `#c026ff`; bg `#0b0620` |

## Lightweight rules

- Primitive geometry only, no textures, no external assets.
- Shared geometries and materials, a small number of meshes per character, instancing for repeated scenery where practical, no shadows.
- Pixel ratio capped at 2, antialias on.
- Game rules testable without a browser.

## Acceptance

- Logic tests pass: wave sizes 1, 2, 4; spawn ticks every 3 s, wave up every 10 s; bullet kills enemy and scores; touch kills player; obstacle blocks player; arena clamp; determinism for the same seed.
- Page loads from a static server with no console errors, canvas renders, movement/shooting/death/restart work.
