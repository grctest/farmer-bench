# Gate 2 — Immediate and stateful (cut_flowers)

Verdict: **Pass (source-derived; not re-probed).**

- Planting persists the stand with a `FlowerCuttingState` (`createFlowerCuttingState`, `src/farmbench/engine/flower-contract.ts:162`) carrying `cutsThisYear`, cycle start and windows.
- Each cut completion runs `applyFlowerHarvestCompletion` (`src/farmbench/engine/crop-completion.ts`) and mints a bunch lot with `flowerHarvestGrade`/`flowerLotGrade` (`src/farmbench/engine/flower-quality.ts:56,225`), charging cutting labour through `flowerCutHoursForAcres`/`flowerCutHoursValueFactor`.
- `hold_flowers` moves bunches into the `flower_cooler` and stamps storage quality; `advanceFlowerQuality` (`flower-quality.ts:153`) decays vase life nightly.
- Demand settlement is persisted per crop/year/day (`settleFloristDemand`, `flower-enterprise.ts:470`), not a UI label.

Evidence: source-verified.
