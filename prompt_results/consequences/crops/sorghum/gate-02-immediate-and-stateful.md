# Gate 2 — Immediate and stateful (sorghum)

Verdict: **Pass (source-derived; not re-probed).**

- `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts:758`) persists the stand and debits seed.
- Drought/stress mutate the stand's cumulative quality product each day (`dailyQualityProduct`, `src/farmbench/engine/phenology.ts`) through the ET-deficit path, not a UI badge.
- Frost/heat kills mutate stand status through `evaluateCropKillGates` (`src/farmbench/engine/crop-kill-gates.ts`).
- Skipping scouting leaves `advancePestPressure` (`src/farmbench/engine/agronomy.ts:940`) writing `infectionPressure`.
- Harvest mints the lot with moisture/grade/test weight in `harvestToInventory` (`src/farmbench/engine/harvest.ts`) on the 56 lb/bu sorghum profile.

Evidence: source-verified.
