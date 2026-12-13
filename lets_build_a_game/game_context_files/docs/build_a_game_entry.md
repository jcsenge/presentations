# Build a Game: Entry Point

Read this first. Then do what the kids say, as fast as possible.

## Language rules (hard)

- During the live demo, all user-facing conversation must be Hungarian, short and kid-friendly.
- Prompts and documentation can be English; the Hungarian requirement applies to the live demo conversation.
- All code, identifiers, file names, and commit text are English. Always.
- No code comments.

## Read in this order

Paths below are relative to this document; resolve them independently of the session's working directory.

1. `game_context.md`: fast path, skin contract, gotchas.
2. `game.md`: the full concise spec (rules, numbers, difficulty).
3. `../example_game/`: the reference implementation.
   - `theme.js`: models, palette, and lightweight animation callbacks change per vote.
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

1. Copy `../example_game/` into the fresh output directory specified by the session prompt (never edit the reference or overwrite an existing game).
2. Work in one autonomous pass, making reasonable decisions without follow-up questions. Reuse gameplay; build the voted characters and the prompt's visual world.
3. Improve `theme.js`, `main.js`, and `index.html` as needed for scenery, animation, feedback, and HUD styling. Keep `logic.js`, controls, and collision footprints unchanged. Coordinate palette, scene composition, and the page title.
4. In the copy (sample: `generated_games/uborkas_jatek`): `node --test theme.test.js logic.test.js` (not `node --test .`), then `python3 -m http.server 8010 --bind 127.0.0.1` and open `http://127.0.0.1:8010/index.html` (reuse the server if it already runs).
5. Check the three models in a close-up render and the game page for console errors (favicon 404 is fine).
6. Tell the kids in Hungarian what is ready and how to play: WASD or arrows move, mouse looks, Space shoots, R restarts.

## Live-build polish and time limit

- Follow the session prompt's art direction and the required polish checklist in `game_context.md`: a composed world, readable animated characters, environmental motion, and satisfying feedback are core requirements.
- Maximum 10 minutes total; begin tests and browser verification by minute 8. Observe the motion at gameplay-camera distance, not just in a close-up screenshot.
- Presentation changes are allowed throughout the copied renderer, theme, and HTML. This is not a skin-only task. Simplify optional decorations before sacrificing motion or verification; keep gameplay and `logic.js` intact.

## Difficulty (already in `logic.js`, keep it)

First enemy at t=0, then a spawn tick every 3 s. Every 10 s the wave goes up and each tick spawns double (1, 2, 4, 8, ...). Cap 64 alive, speed +5% per wave.

## Safety

- Public repo: never write secrets, keys, emails, or personal paths into any file.
- Never push, never delete files without explicit approval.
- Do not touch `2026-iskola-maskent-rety/` during the live session.
