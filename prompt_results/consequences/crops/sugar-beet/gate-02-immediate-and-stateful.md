# Gate 2 — Immediate and stateful (sugar_beet)

Verdict: **Pass (source-derived; not re-probed).**

- `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts:758`) persists the stand and debits seed.
- Harvest mints a tonne-denominated lot with measured sugar/tare/value factor (`sugarBeetQuality`, `src/farmbench/engine/crop-quality.ts:323-354`) through `harvestToInventory` (`src/farmbench/engine/harvest.ts`).
- Clamp holding is persisted on the lot: `rootHoldingDays` window (`crop-quality.ts:361`), monthly rot multipliers `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` (1/1.8/2.4/3 for protected/warm/wet/frozen), and `protectClampLot` (`crop-quality.ts:2557`).
- Frost exposure stamps a bounded loss (`rootFrostExposureLossPct`).
- Rough lifting raises tare at harvest, which persists into the value factor.

Evidence: source-verified.
