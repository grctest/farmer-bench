# Gate 2 — Immediate and stateful (sunflower_flowers)

Verdict: **Pass (source-derived; not re-probed).**

- Planting persists the stand with a `FlowerCuttingState` (`createFlowerCuttingState`, `src/farmbench/engine/flower-contract.ts:162`).
- Each cut completion runs `applyFlowerHarvestCompletion` (`src/farmbench/engine/crop-completion.ts`) and mints a bunch lot graded by `flowerHarvestGrade`/`flowerLotGrade` (`src/farmbench/engine/flower-quality.ts:56,225`).
- `hold_flowers` moves bunches into the `flower_cooler` and stamps storage quality; `advanceFlowerQuality` (`flower-quality.ts:153`) decays vase life nightly.
- Sclerotinia pressure is persisted on the field/lot path via `advancePestPressure` (`src/farmbench/engine/agronomy.ts:940`) and `sclerotiniaTimingGrade` (`src/farmbench/engine/crop-quality.ts:2092`).
- Demand settlement persists per crop/year/day (`settleFloristDemand`, `flower-enterprise.ts:470`).

Evidence: source-verified.
