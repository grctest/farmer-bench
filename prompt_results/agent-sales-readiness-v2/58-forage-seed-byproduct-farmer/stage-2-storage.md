# Stage 2: Storage

Status: **Stored hay lots are real state debited by sale and spoilage.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `FORAGE_STORAGE` (`src/farmbench/engine/forage.ts:101-106`) and capacities (`:115-122`); night spoilage/combustion consumes inventory and posts losses (`:451-540`).
- `sell_forage` resolves the lot and calls `sellSpotLot` (`src/farmbench/tools/registry/markets.ts:545-560,624-634`), debiting quantity. Verdict: **works**.
