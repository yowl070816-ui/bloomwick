# Bloomwick

An original browser survival game for the make.fun bounty
[Make the best survival game](https://make.fun/bounty/best-survival-game-20261130-2200).

You are the Wickherd of a last wildflower glade. By day the cups open and you gather
**Nectar**, **Pollen** and **Silk**. Spend them to build a **Wickhearth**. By night the
meadow closes and **ink-moths** hunt anyone left in the dark. Keep your health and hunger
up until the wick goes out.

## Play

Needs Node.js 22.18 or later. There is no build step.

```bash
node --experimental-strip-types serve.ts
```

Then open http://localhost:8080 in a desktop browser.

- Move: WASD or arrow keys
- Sprint: Shift
- Gather: E or click a flower, silk-pod or pollen mote
- Build a wickhearth: F (needs 4 Nectar, 3 Pollen, 2 Silk)
- Eat nectar: Q, right-click, or click the Nectar slot
- Pause: P or Escape
- Mute: M
- Start or restart: Space, Enter, or click

The game is only the static files under `game/`. It loads nothing from the network.

## Hand the game in (local)

```bash
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node --experimental-strip-types main.ts
```

That copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

## Screenshots

The four stills in `screenshots/` are real 1280×720 renders of this game, taken
through `?shot=day|night|critical|over&seed=1` once `window.__shotReady` is set.
To recapture them, with Chrome installed:

```bash
node scripts/capture-shots.mjs
```

## License

MIT. See `LICENSE`.
