Build a delightful, polished 3D mini-game in one autonomous pass, within 8 minutes, using parallel subagents (see the entry doc). Make it playable fast, then pour effort into FLASHY ANIMATIONS, DEPTH, and a living world. Success: kids recognize their characters immediately, see a living world before touching the controls, and feel every successful hit.

Read `../../game_context_files/docs/build_a_game_entry.md` relative to this file. Copy `../../game_context_files/example_game/` into a fresh `game/` beside this prompt; use a numbered directory if occupied. Work only in that copy. Reuse tested gameplay, not the starter's visual style.

## The kids' world

Space dog 🐶🚀, smiling ice-cream enemies 🍦, fluffy cloud obstacles ☁️. Shoot golden stars; hits pop into confetti. Cheerful, expressive, never scary or violent.

## Art direction

- A low-poly storybook alien garden: midnight-blue sky, mint plants, peach enemies, lavender clouds, golden accents. Keep characters distinct from the scenery at gameplay-camera distance.
- Compose the opening view like a miniature movie set: foreground foliage, clear playable middle ground, distant floating islands. Cluster trees, flowers, and mushrooms around a landed rocket, glowing pond, and giant candy tree; make one landmark the visual centerpiece.
- Use soft lighting, fog, emissive accents, and cheap halos. Re-theme the open world in `world.js` with depth and landmarks; keep spawn and movement lanes clear. Favor strong silhouettes and intentional clusters over tiny details or random clutter.

## Make it breathe and respond

- Dog: breathing, movement bounce, wagging tail. Ice creams: playful, out-of-sync wobble. Clouds: gentle floating visuals. Plants sway; a few fireflies drift. Visible life even before play begins.
- Stars spin, hits burst into confetti, score briefly pops. Style the HUD to match; keep instructions readable and the action unobstructed. No camera shake or flashing.
- Optional, only after the essentials: two friendly decorative creatures hopping near the boundary, without AI/pathfinding or new mechanics.

## Build smart

- Freely improve theme, scene, and UI; preserve `logic.js`, controls, collision footprints, and tests. Bundled Three.js only: shared low-poly geometry/materials, instanced foliage where useful, sine-wave animation, capped particles. Animate visual children, not collision roots; keep restart clean.
- No downloads, dependencies, real-time shadows, bloom pipeline, or engine rewrite. Prioritize working game → composition/readability → visible motion → feedback → extras. Simplify props before sacrificing animation or verification.

## Finish

- Decide autonomously. By minute 6, stop adding features: run tests, serve the game, inspect the gameplay-camera view and several seconds of motion, and verify controls/hits/restart where supported. Fix blockers; report unverified checks honestly.
- Final visual check: **Does it read instantly, move visibly, and reward interaction?** Capture a screenshot at gameplay distance.
- Live demo conversation: brief, kid-friendly Hungarian. Code is English without comments. No deletion or pushing. Finish with what you built and the working URL.
