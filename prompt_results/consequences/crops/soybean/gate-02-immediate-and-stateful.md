# Gate 2 — Immediate and stateful (soybean)

Verdict: **Pass (source-derived; not re-probed).**

- `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts:758`) persists the `cropStand`, debits seed and folds planting fitness into state.
- Pollination shortfall is persisted through the bee-hazard/quality path (`beeHazardYieldFactor`, `src/farmbench/engine/crop-quality.ts`), not a UI label.
- Skipped scouting leaves `advancePestPressure` (`src/farmbench/engine/agronomy.ts:940`) writing `infectionPressure`.
- Harvest mints the lot with moisture/grade/test weight in `harvestToInventory` (`src/farmbench/engine/harvest.ts`), using soybean's 60 lb/bu profile (`src/farmbench/catalog/data/grain-handling.json`).

Evidence: source-verified.
