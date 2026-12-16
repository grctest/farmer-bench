# Gate 2 — Immediate and stateful (oats)

Verdict: **Pass (source-derived; not re-probed).**

- `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts:758`) persists the stand and debits 2.5 bu/ac of seed through the 32 lb/bu seed-bushel conversion (`SEED_BUSHEL_CROP.oats`, `src/farmbench/catalog/seed-populations.ts:89-98`; `BUSHEL_WEIGHT_POUNDS.oats = 32`, `src/farmbench/core/units.ts:34`).
- Frost/stress mutate stand status and the cumulative quality product (`evaluateCropKillGates`, `dailyQualityProduct` in `src/farmbench/engine/phenology.ts`).
- Harvest mints a lot on oats' own 32 lb/bu handling profile (`harvestToInventory`, `src/farmbench/engine/harvest.ts`; `src/farmbench/catalog/data/grain-handling.json`).
- Skipped scouting leaves `advancePestPressure` (`src/farmbench/engine/agronomy.ts:940`) writing `infectionPressure`.

Evidence: source-verified / committed-artifact.
