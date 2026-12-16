# Gate 2 — Immediate and stateful (sunflower)

Verdict: **Pass (source-derived; not re-probed).**

- `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts:758`) persists the stand and debits seed.
- Pollination shortfall reaches persisted quality/grade through the bee path (`pollinationSensitivity`, `src/farmbench/engine/bees.ts`; `beeHazardYieldFactor`, `src/farmbench/engine/crop-quality.ts`).
- Sclerotinia pressure is persisted via `advancePestPressure` (`src/farmbench/engine/agronomy.ts:940`) and graded by `sclerotiniaTimingGrade` (`src/farmbench/engine/crop-quality.ts:2092`).
- Harvest mints a pound-denominated lot in `harvestToInventory` (`src/farmbench/engine/harvest.ts`); the 28–32 lb/bu test-weight band is a quality input, not a conversion of the lot's lb quantity.
- Bird/shatter losses are persisted exposure effects (`birdDamagePctForExposure`, `src/farmbench/engine/wildlife.ts:448`).

Evidence: source-verified.
