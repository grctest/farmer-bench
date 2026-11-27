# Stage 4: Forage sale

Status: **Engine quote authoritative; caller price silently ignored.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `sell_forage` (`src/farmbench/tools/registry/markets.ts:513-647`) enforces product hay/silage, positive quantity, lien gate (`:562-572`), wet-bale gate (`:573-580`), catalog price (`:581-586`) and `settledLotPriceCents` (`:592-605`).
- No `price` input is read and no `ignoredArgs` is reported (contrast `sell_product` at `:684-686`). Verdict: **works with silent rejection** (F-01).
