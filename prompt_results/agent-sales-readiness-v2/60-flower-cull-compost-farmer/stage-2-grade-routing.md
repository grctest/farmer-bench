# Stage 2: Grade routing

Status: **Cull grade is stamped from state and cannot be relabeled by caller.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `flowerHarvestGrade` (`src/farmbench/engine/flower-quality.ts:53-65`) is called by `evaluateFlowerQuality` (`:71-108`) at `src/farmbench/engine/crop-quality.ts:761-783`; lot grade is published from `storageQuality.flowerQuality.grade` at `src/farmbench/engine/postharvest.ts:486-496`.
- `sell_direct` uses state-derived grade and ignores caller grade (`src/farmbench/tools/registry/market-channels.ts:691-699`). Verdict: **works**.
