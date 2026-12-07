# Stage 3 — Wet-spring denitrification and leaching

Do saturated conditions actually remove nitrate from the pool?

## What works

- `dailyDenitrificationLossKgHa` is zero below the onset WFPS, then scales with the squared anaerobic factor between onset and full, by nitrate pool and an Arrhenius-like temperature term, capped at the available nitrate (`src/farmbench/engine/soil.ts:890-939`).
- The live onset/full band is `DENITRIFICATION_ONSET_WFPS = 0.5` / `DENITRIFICATION_FULL_WFPS = 0.75` (`src/farmbench/engine/soil.ts:452-454`).
- `nitrateLeachingKgHa` removes up to 15 % of leachable nitrate scaled by drainage/basis (`src/farmbench/engine/soil.ts:492-515`).
- Both losses are posted through `applyNutrientFlux` and entered in the mass balance each update (`src/farmbench/engine/soil.ts:611-652`).

## What is broken or missing for an AI agent

- **Wet-spring retention is not fed from the season's rain.** At fertiliser booking, `fallNitrogenOrderCheck` builds the retention from `springPrecipMm`, which is only whatever the caller passes and defaults to 0 (`src/farmbench/tools/work-order-planning.ts:388-429`, `src/farmbench/tools/registry-work-orders.ts:1631-1645`). `wetSpringRetentionFromHistory` and `precipMmBeforeDay` exist (`src/farmbench/engine/nutrient-timing.ts:65-100`) but have no production caller. So a wet spring is only priced if the agent supplies the number itself. (High, F-1.)
- Denitrification and leaching are physically driven, but the agent-facing balance uses a different gate from the simulation (stage 5).

## What is live

Saturated, warm soil genuinely removes nitrate from the pool in settlement; the losses are not cosmetic.
