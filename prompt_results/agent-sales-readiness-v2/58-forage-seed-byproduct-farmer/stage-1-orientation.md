# Stage 1: Orientation

Status: **Forage forecast, storage bands and grade lots are observable.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/engine/observe.ts:485-502` publishes forage forecast, `eligibleCrops`, `storageBands` from `FORAGE_STORAGE`, `priceFactorNow` and `cutWindow` with enabling tool `manage_forage`.
- `src/farmbench/engine/observe-views.ts:466,499-506` publishes lot grade and flower grade; `get_market_channels` (`src/farmbench/tools/registry/quotes.ts:281-350`) lists hay channels. Verdict: **works**.
