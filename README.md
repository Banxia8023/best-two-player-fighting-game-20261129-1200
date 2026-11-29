# best-two-player-fighting-game-20261129-1200

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Banxia8023/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Banxia8023/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Ember Clash** — a two-player fighting game for the make.fun bounty "Make the best two-player fighting game". Two original fighters, Kestrel the Swift Falcon and Boulder the Stone Bear, duel in a sunset arena: best of three rounds, 60-second timer, health and meter bars, hitstop, blocking with chip damage, and a special move each once the meter is full. Pure static files under `game/`, no build step, no network — open `game/index.html` in desktop Chrome and play.

## Play

- **P1 (Kestrel):** A/D move · W jump · S block · F punch · G kick · H special (Ember Bolt fireball)
- **P2 (Boulder):** ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special (Quake Slam)
- Hold S / ↓, or hold away from your opponent, to block. Blocking still takes chip damage.
- Fill your meter by dealing and taking damage; at full meter your special is ready (your fighter glows).
- First to win 2 rounds takes the match. Click **START MATCH** or press Enter.

## How it is built

- `game/src/config.js` — every tuning number in one place
- `game/src/fighter.js` — a fighter's state machine (idle, walk, jump, block, attack, stun, down)
- `game/src/combat.js` — hit resolution, projectiles, rounds, timer, hitstop, particles
- `game/src/stage.js` — the sunset arena: sky, sun, mountains, braziers, embers
- `game/src/render.js` — the fighters, HUD, banners, title screen
- `game/src/input.js` — keyboard and mouse, per-player key maps
- `game/src/audio.js` — synthesized sound effects (WebAudio, no audio files)
- `game/src/shots.js` — staged screenshot scenes (`?shot=fight|clash|ko|start`)
- `game/src/random.js` — seeded RNG so scenes are reproducible
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes the dossier with the vendored make.fun library

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

Screenshots are staged scenes of the game itself, taken in headless Chrome: `shots.json` lists each shot and its `?shot=` query.

## License

MIT. Ember Clash is an original game: its own fighters, art, sounds and names.
