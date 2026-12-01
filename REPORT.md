# Bloomwick — local entry report

Bounty: Make the best survival game
https://make.fun/bounty/best-survival-game-20261130-2200

This repository is a kit-compliant local entry. It has not been submitted, the
throwaway keypair was not registered with make.fun, and nothing was pushed to
GitHub.

## Theme

**Bloomwick.** You are the Wickherd in a last wildflower meadow. The colour
script is peach-gold day against indigo-violet night, with magenta cupblooms,
gold disk flowers, teal bells, and a cyan brook. It is not a block world, a
brown forest, or a sidescroller mine.

The loop is gather → build → face a threat across a real day/night cycle:

- Gather Nectar from open flowers, Pollen from drifting motes, Silk from pods.
- Build a labelled **Wickhearth** (4 Nectar + 3 Pollen + 2 Silk). At night its
  light holds the moths back and slowly warms health.
- **Ink-moths** hunt after dusk; contact drains health. Hunger drains always,
  faster at night and while sprinting. Eat nectar to recover. When health
  reaches 0, the wick goes out.

## Required on-screen elements

Every screenshot is a 1280×720 JPEG under 256 KiB and shows all of these:

| Requirement | How it is shown |
| --- | --- |
| Character on a world | The hooded **Wickherd**, labelled, with a lantern-staff, on the meadow and brook |
| Day and night | Sky band plus badge: peach-gold sky and sun for **DAY**, indigo sky, stars and crescent moon for **NIGHT**. Flowers open by day and close at night. Night adds a lantern glow around the Wickherd and the wickhearth. |
| Health | Top-left **HEALTH** bar, thick, numbered, rose on a dark panel |
| Hunger | Top-left **HUNGER** bar, thick, numbered, amber on the same panel |
| Small inventory | Bottom-center **INVENTORY** with three large labelled slots: Nectar, Pollen, Silk, and counts |
| Something gathered | Inventory counts, and a **+1 NECTAR** float in the day and night stills |
| Something built | A **WICKHEARTH** (basin, flame, nameplate) already standing in every still |
| A threat on screen | **Ink-moths** with magenta vein-wings, an **INK-MOTH** label, and a top **THREAT · INK-MOTH** banner |
| Game-over / critical | `3-critical.jpg`: health 18 labelled **HEALTH · CRITICAL**, hunger 12, **STARVING**, moths close in. `4-over.jpg`: health 0, fallen Wickherd, slim **THE WICK WENT OUT** banner; hearth, moths, hunger, inventory and night sky remain visible. |

Cover shot (first by name): `screenshots/1-day.jpg`.

## How to run

Node.js 22.18 or later (this box has v24.22.1). No build step.

Play:

```bash
cd /workspace/make-fun/survival-entry
node --experimental-strip-types serve.ts
```

Open http://localhost:8080 (or `?shot=day&seed=1` and the other shot queries in
`shots.json`).

Write the grader payload locally (MAKEFUN_OUTPUT_DIR stands in for `/output`):

```bash
cd /workspace/make-fun/survival-entry
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node --experimental-strip-types main.ts
```

`main.ts` copies `game/` and `screenshots/` and writes `dossier.json` with
`buildDossier` from `vendor/makefun-game.ts` (copied from the official kit and
left unchanged). Recapture stills, if Chrome is available, with
`node scripts/capture-shots.mjs`.

## File tree

```
/workspace/make-fun/survival-entry/
  LICENSE                         MIT (written by makefun init)
  README.md
  REPORT.md
  main.ts                         hands the game in
  serve.ts                        local static server for game/
  shots.json                      screenshot names and ?shot= queries
  .gitignore
  vendor/makefun-game.ts          official kit copy, unchanged
  game/index.html
  game/src/config.js              palettes and tuning
  game/src/random.js              seeded RNG
  game/src/input.js               keyboard and mouse
  game/src/audio.js               synthesized Web Audio, no files
  game/src/world.js               gather, build, vitals, day/night, moths
  game/src/render.js              world, HUD, day/night sky
  game/src/shots.js               ?shot=day|night|critical|over staging
  game/src/main.js                loop and screenshot mode
  screenshots/1-day.jpg
  screenshots/2-night.jpg
  screenshots/3-critical.jpg
  screenshots/4-over.jpg
  scripts/capture-shots.mjs       local Chrome capture helper
  scripts/shots-data.mjs
  .makefun/freshness.json         source-bundle drand anchor from init
```

The official kit was unpacked at
`/workspace/make-fun/survival-kit/best-survival-game-20261130-2200-kit/`.

A throwaway Solana keypair used only so `makefun init` could write the anchor
lives at `/workspace/make-fun/secrets/makefun-keypair.json` (mode 600). It was
not registered with make.fun and is not in this repository.

## Kit checks run

- `vendor/makefun-game.ts` SHA-256
  `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`
  matches the kit starter file byte for byte.
- Every `game/src/*.js` file parses with `node --check`.
- There are no `fetch`, `XMLHttpRequest`, `WebSocket`, or `http(s):` references
  under `game/`.
- `MAKEFUN_OUTPUT_DIR=/tmp/bloomwick-out node --experimental-strip-types main.ts`
  exited 0 and wrote:
  - `game/` with `index.html` and the modules
  - four JPEGs in `screenshots/`
  - `dossier.json` (`makefun/dossier/v1`, 455,747 bytes, under the 1.5 MiB cap,
    4 images, source text 81,670 bytes, under the 160 KiB text cap)
- Screenshots, all real Chrome renders of this game after `window.__shotReady`:

  | File | Size | Pixels |
  | --- | --- | --- |
  | 1-day.jpg | 77,041 bytes | 1280×720 |
  | 2-night.jpg | 63,887 bytes | 1280×720 |
  | 3-critical.jpg | 62,378 bytes | 1280×720 |
  | 4-over.jpg | 74,941 bytes | 1280×720 |

  Long side 1280, short side 720 (≥ 480), each under 256 KiB.
- `makefun init --competition best-survival-game-20261130-2200 --license MIT`
  printed `makefun anchor 0b006598dbabe3226bd324b8550aefc3d3972388 round 34440491`
  and created the sha1 root commit (freshness only) plus the LICENSE commit.
- `makefun check --kit <unpacked kit> --repo /workspace/make-fun/survival-entry`
  was run on the game commit (exit 1, expected: no transcripts were bundled).
  Local and intake checks that do not need an account or transcripts all passed:

  - competition_open: pass
  - snapshot: pass (24 files, 443,629 bytes, within caps)
  - license_osi: pass (SPDX MIT)
  - entrypoint: pass (`main.ts` selects node22)
  - repo_created_after_open: pass (beacon root `0b006598dbabe3226bd324b8550aefc3d3972388`,
    drand round 34440491, emitted 2026-12-01 19:33:57 Beijing time / UTC+8,
    after the opening)
  - prerequisites, strategy_note, committed_secret: skip (as designed)

  Failed or deferred, all expected and left undone:

  - transcripts_present: fail — "no transcripts were uploaded"
  - the other thinking_* transcript checks: skip, because none were parsed
  - repo_public: skip — source-bundle entries have no GitHub repo to publish
  - repo_owner, source_bundle, duplicate_snapshot: checked only at submission

  `ok` was false solely because of the missing transcripts. Nothing was submitted.

## What is left (not done, on purpose)

- make.fun login / register / API key
- Uploading agent transcripts (this session is not a make.fun record)
- Pushing the repository to GitHub
- Submitting the entry (`makefun submit` was not run)
- Claiming any prize

The game is playable from its own static files and is ready for later
submission once an account, transcripts, and a public repo or source bundle
upload are handled in the user's own session.
