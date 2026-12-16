# Gate 2 — Immediate and stateful (dry_bean)

Verdict: **Pass (source-derived; not re-probed).**

- `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts:758`) persists the stand and debits seed.
- Sclerotinia pressure is persisted through `advancePestPressure` (`src/farmbench/engine/agronomy.ts:940`) and graded at `sclerotiniaTimingGrade` (`src/farmbench/engine/crop-quality.ts:2092`).
- Harvest completion applies pod-shatter loss to the lot quantity (`dryBeanPodShatterLb`, `src/farmbench/engine/crop-completion-harvest.ts:1260`) and mints the lot with moisture/grade (`harvestToInventory`, `src/farmbench/engine/harvest.ts`).
- Dryer batches stamp heat damage on the lot (`cropHeatDamageShare`, `clampDryBeanHeatRecovery`, `src/farmbench/engine/drying.ts:888-897`).
- A wet lot's wet-holding clock is persisted (`advanceWetHoldingClocks`, caller `src/farmbench/engine/market-system.ts:528`).

Evidence: source-verified.
