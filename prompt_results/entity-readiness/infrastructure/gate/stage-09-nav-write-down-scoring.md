# Stage 9 — NAV, write-down and scoring

**Result: Functional.**

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| NAV authority | `max(0, round(basis*condition/100) - round(failed?repairCost:0))` per asset | `src/farmbench/engine/scoring-nav-helpers.ts:35-48` | source-verified |
| Basis | `infrastructureRegistrationCostCents(kind)` (100,000 for gate) | `src/farmbench/engine/scoring-nav-helpers.ts:38`; `infrastructure-service.ts:85` | source-verified |
| Failed write-down | `repairCostCents` (15,000) once | `src/farmbench/engine/scoring-nav-helpers.ts:40` | source-verified |
| Restored | Repair → condition 100, `failed:false` → full basis | `src/farmbench/engine/infrastructure-assets.ts:976-986` | source-verified |
| Delegation | `infrastructureAssetNavCents` → single pricer | `src/farmbench/engine/infrastructure-service.ts:353-359` | source-verified |
| Structure write-down | `applyStructureConditionWrite` in weather damage | `src/farmbench/engine/infrastructure-assets.ts:1275`, `:1281-1287` | source-verified |
| Bin spoilage step | `FAILED_BIN_SPOILAGE_STEP = 0.25`, capped 2x | `src/farmbench/engine/infrastructure-assets.ts:1157-1200` | source-verified |
| Sale side | `failedStorageSpoilageFactor` imported by market system | `src/farmbench/engine/market-system.ts:45` | source-verified (import); path not re-probed |

## Trace

Gate NAV is condition-priced at the registration basis with a single `repairCostCents` haircut while failed; storm/flood lower `conditionPct` so NAV falls at read without a second pricing path, and repair restores it. The failed-bin spoilage step is specific to storage kinds, so a failed gate correctly does not raise grain spoilage. The asset write-down is computed at scoring time from persisted condition, not posted by the weather function (see F-06).
