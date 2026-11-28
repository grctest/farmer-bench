# Verification log — spoil and relabel

All entries produced in this re-audit against the current tree.

| Check | Method | Result | Evidence |
|---|---|---|---|
| `advanceWetHoldingClocks` stamp requirement | source read | skips lots missing stamp (`storage-logistics.ts:423–449`) | source-verified |
| Night shrink/mixing/silo wiring | source read | `market-system.ts:378–437` | source-verified |
| `binMixingSpoilageShare` 25% cap | source read | `:776` `Math.min(0.25, …)` | source-verified |
| Mycotoxin → `sample` grade | source read | `drying.ts#effectiveGradeForLot`, `markets.ts:742,853` | source-verified |
| Flower grade stamped from health | source read | `flower-quality.ts#flowerHarvestGrade` | source-verified |
| `daysBeforeMaturity` for flowers | source read | `crop-completion.ts:1729–1730` = 0 | source-verified |
| Monotonic warm-hold decay | source read | `advanceFlowerQuality` | source-verified |
| Settled price cap and `source` label | source read | `market-sale-paths.ts:270–281` | source-verified |

Provider-free; no workspace file outside the eight assigned folders modified.
