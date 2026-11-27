# Stage 7: Catalog and tool wiring

Status: **Flower-cull product absent; sale channel present; nearest owners named.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- No flower-cull product exists in catalog product files; `flower_cull` exists as a sale channel in `markets.json`.
- Nearest verified owners: `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (cull haircut), `src/farmbench/engine/flower-contract.ts#FLOWER_GRADES`, `src/farmbench/engine/manure-storage.ts#buildCompostPile`, `src/farmbench/engine/waste-system.ts#WASTE_DUTY_KINDS`. `flowerLotGrade` (`src/farmbench/engine/flower-quality.ts:195`) has zero callers. Verdict: **partial**.
