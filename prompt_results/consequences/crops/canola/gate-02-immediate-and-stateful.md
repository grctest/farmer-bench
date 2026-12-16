# Gate 2 — Immediate and stateful (canola)

Verdict: **Pass (source-derived; not re-probed).**

- `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts:758`) persists the stand and debits 5.5 lb/ac of tiny seed through the seed-population path (`src/farmbench/catalog/seed-populations.ts`).
- Crust/stand loss and pollination shortfall mutate persisted stand/quality state, not just a warning: `crustingEmergenceLossFraction` feeds stand survival at planting; `beeHazardYieldFactor` feeds quality/grade.
- Skipping scouting leaves `advancePestPressure` (`src/farmbench/engine/agronomy.ts:940`) writing `infectionPressure`.
- Harvest mints the lot with moisture/grade in `harvestToInventory` (`src/farmbench/engine/harvest.ts`) on the 50 lb/bu canola profile.

Evidence: source-verified.
