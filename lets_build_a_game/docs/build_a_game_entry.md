# Build a Game: Entry Point

Read this first. Then do what the kids say, as fast as possible.

## Language rules (hard)

- The kids talk to you in Hungarian. Reply in Hungarian, short and kid-friendly.
- All code, identifiers, file names, and commit text are English. Always.
- No code comments.

## Read in this order

1. `lets_build_a_game/docs/game_context.md`: fast path, skin contract, gotchas.
2. `lets_build_a_game/docs/game.md`: the full concise spec (rules, numbers, difficulty).
3. `lets_build_a_game/example_game/`: the reference implementation.
   - `theme.js`: the only file that changes per vote.
   - `logic.js` and `logic.test.js`: pure rules and 38 tests, do not edit for a re-skin.
   - `main.js` and `index.html`: scene, input, HUD, overlays.
   - `vendor/three.min.js`: three.js r160, offline.

## The vote

The "Ti döntötök!" slide collects three answers from the kids:

| Slot | Function in `theme.js` | Footprint radius |
|---|---|---|
| Ellenségek (enemies) | `createEnemy` | 0.6 |
| Akadályok (obstacles) | `createObstacle` | 1.2 |
| Főszereplő (main character) | `createPlayer` | 0.5 |

## Do this

1. Copy the reference: `cp -r lets_build_a_game/example_game lets_build_a_game/generated_games/<short_name>` (never edit the reference in place).
2. Spawn three subagents in parallel, one per slot. Each edits only its own `create*` function and its materials in `getKit` inside the copy's `theme.js`.
3. Pick a new complementary palette (player and bullets vs enemies, obstacles as a third accent). Update `<title>` in `index.html`.
4. In the copy (sample: `generated_games/uborkas_jatek`): `node --test theme.test.js logic.test.js` (not `node --test .`), then `python3 -m http.server 8010 --bind 127.0.0.1` and open `http://127.0.0.1:8010/index.html` (reuse the server if it already runs).
5. Check the three models in a close-up render and the game page for console errors (favicon 404 is fine).
6. Tell the kids in Hungarian what is ready and how to play: WASD or arrows move, mouse looks, Space shoots, R restarts.

## Difficulty (already in `logic.js`, keep it)

First enemy at t=0, then a spawn tick every 3 s. Every 10 s the wave goes up and each tick spawns double (1, 2, 4, 8, ...). Cap 64 alive, speed +5% per wave.

## Safety

- Public repo: never write secrets, keys, emails, or personal paths into any file.
- Never push, never delete files without explicit approval.
- Do not touch `2026-iskola-maskent-rety/` during the live session.
