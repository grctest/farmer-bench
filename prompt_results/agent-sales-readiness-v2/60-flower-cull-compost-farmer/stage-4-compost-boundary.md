# Stage 4: Compost boundary

Status: **Compost accepts manure-only feedstock; flower cull has no route.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `buildCompostPile` (`src/farmbench/engine/manure-storage.ts:685-735`) requires a manure facility and `feedstockKg <= facility.levelKg` (`:699-705`), debits facility level (`:726-730`).
- Finished mass bounded by `COMPOST_FINISHED_SHARE=0.55` (`:90,720-723`); turns/cure `COMPOST_TURNS_REQUIRED=3`, `COMPOST_CURE_DAYS=60` (`:88-89,515`). No flower-cull feedstock seam. Verdict: **missing route** (F-02).
