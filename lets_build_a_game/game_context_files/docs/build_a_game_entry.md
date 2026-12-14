# Build a Game: Entry Point

Read this first, then do what the kids voted, as fast as possible.

## Hard rules

- Live conversation: Hungarian, short, kid-friendly. Code, identifiers, file names: English, no comments.
- Maximum 8 minutes. Playable first, then FLASHY ANIMATIONS, DEPTH, and a living world. Never trade playability for decoration.
- Public repo: no secrets, keys, emails, or personal paths. Never push, never delete files. Do not touch `2026-iskola-maskent-rety/`.

## Read (paths relative to this file)

1. `game_context.md`: contracts, polish checklist, gotchas.
2. `game.md`: rules and numbers.
3. `../example_game/`: reference implementation.

## The vote

| Slot | `theme.js` function | Footprint radius |
|---|---|---|
| Ellenségek (enemies) | `createEnemy` | 0.6 |
| Akadályok (obstacles) | `createObstacle` | 1.2 |
| Főszereplő (player) | `createPlayer` | 0.5 |

## Do this

1. Copy `../example_game/` into the fresh output directory from the session prompt. Never edit the reference or overwrite an existing game.
2. Write a short shared contract (palette, names, signatures), then launch the parallel subagents below in the background at once.
3. Integrate. Keep `logic.js`, controls, and collision footprints unchanged.
4. By minute 6: in the copy run `node --test theme.test.js logic.test.js`, serve with `python3 -m http.server <free port> --bind 127.0.0.1`, open `/index.html`, watch several seconds of motion at gameplay distance, check the console.
5. Tell the kids in Hungarian what is ready: WASD/arrows move, mouse looks, Space shoots, R restarts. Give the URL.

## Parallel subagents

| Subagent | Owns | Delivers |
|---|---|---|
| Characters | `theme.js` | Voted player, enemy, obstacle, star bullet, confetti pop, idle/move animation |
| World | `world.js` | Re-themed ground, landmarks, instanced props, sky, ambient particles, colliders |
| Feel/UI | `main.js`, `index.html` | HUD style, score pop, lighting/fog, camera feel, minimap colors |
| Extra (optional) | one new file | Decorative creatures/effects behind one `animate(seconds)` function |

Every subagent prompt includes:
- Edit only owned files; follow the shared contract exactly; no new cross-file APIs.
- No deletion, git changes, pushing, installs, or downloads; bundled three.js only; English code, no comments.
- Time box about 3 minutes; simple and working beats ambitious.
- Verify only your part (`node --check` or named tests); never start servers or browsers.
- Reply in at most 6 lines: files, result, verification, contract deviations.

The main agent never edits a running subagent's files, then runs full tests and the browser check itself.
