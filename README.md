[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/tanakatsu33/best-maze-game/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/tanakatsu33/best-maze-game/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

# LUMEN — The Drowned Archive

An original illustrated maze expedition through a submerged memory archive. Find three luminous prisms, awaken the golden exit, and chart your way home across three increasingly intricate procedural depths.

- **Move:** WASD / arrow keys, or click a charted passage to walk there.
- **Echo:** Space / Echo Pulse reveals all halls for four seconds, but adds eight seconds to your run. Later depths have fewer charges.
- **Phase stitch:** Face an interior wall by trying to move into it, then press E / Phase Stitch. One use per depth opens that wall permanently, at a twelve-second cost.
- **Survey:** Uncharted halls stay hidden in ink. Walking reveals up to two cells along open passages, never through walls, and both maps retain your discoveries. The exit appears once surveyed (or temporarily during Echo); distant prisms remain guiding landmarks. Your actual footsteps leave an etched thread on the board.
- **Finish:** Recover every prism and enter the gold portal. Each depth reports time, steps, and exploration; the final screen totals the expedition.

No downloads, dependencies, tracking, external assets, or build step. Art is drawn in Canvas; sounds are synthesized with WebAudio. Open `game/index.html` through any static HTTP server.

## Local play

```sh
node serve.ts
# http://localhost:8080
```

## Deterministic hand-in

```sh
MAKEFUN_OUTPUT_DIR=/tmp/lumen-output node main.ts
```

`main.ts` copies the static game and real browser screenshots, then uses the kit's unchanged `vendor/makefun-game.ts` to produce its dossier. Browser randomness generates a fresh maze each expedition; packaging is byte-deterministic.

Source responsibilities: `maze.js` generates connected, braided mazes and paths; `run.js` handles input, exploration, progression and scoring; `render.js` paints the archive and minimap; `audio.js` synthesizes sounds.

## Browser verification

`tools/verify.mjs` uses the workspace's local Playwright/Chromium installation as development-only tooling, starts `serve.ts` with Node 22, plays all three depths using keyboard and mouse, and captures four unedited browser JPEGs. It is not loaded by the game or packaging entrypoint.

MIT licensed. Built for make.fun; not submitted by this builder.
