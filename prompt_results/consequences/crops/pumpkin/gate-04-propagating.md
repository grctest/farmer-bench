# Gate 4 — Propagating (pumpkin)

Verdict: **Pass (source-derived; not re-probed).**

- Unharvested pumpkin **is** a named carry-over marker (`UNHARVESTED_HISTORY_MARKERS.pumpkin`, `src/farmbench/engine/field-history.ts:691`) and flows into the successor's planting fitness through `unharvestedCarryoverFitnessFactor` (`field-history.ts:745`) via `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts`). This is the reference implementation other crops lack.
- Bloom spray beside hives reaches the apiary through `beeHazardYieldFactor` (`src/farmbench/engine/crop-quality.ts`).
- Shared holding: `binMixingSpoilageShare` (`src/farmbench/engine/storage-logistics.ts`) prices a rotting lot damaging its neighbours.
- Weed seedbank (`advanceWeedSeedbank`, `src/farmbench/engine/soil.ts`) carries to the next crop.
- Adjacency alone spreads nothing (`OFF_FARM_SPREAD_SCOPE`).

Evidence: source-verified.
