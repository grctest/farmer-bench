# Stage 9 — NAV, write-down and scoring

**Result: Functional.**

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| NAV authority | `infrastructureAssetNavValueCents` reduces over assets: `max(0, round(basis*condition/100) - round(failed?repairCost:0))` | `src/farmbench/engine/scoring-nav-helpers.ts:35-48` | source-verified |
| Basis | `infrastructureRegistrationCostCents(kind)` (100,000 for fence) | `src/farmbench/engine/scoring-nav-helpers.ts:38`; `infrastructure-service.ts:85` | source-verified |
| Failed write-down | `repairCostCents` (15,000) subtracted once when `failed` | `src/farmbench/engine/scoring-nav-helpers.ts:40` | source-verified |
| Restored on repair | Repair sets condition 100 and `failed:false`, returning NAV to full basis | `src/farmbench/engine/infrastructure-assets.ts:976-986` | source-verified |
| Delegating helper | `infrastructureAssetNavCents` delegates to the single pricer | `src/farmbench/engine/infrastructure-service.ts:353-359` | source-verified |
| Structure write-down | `applyStructureWeatherDamage` writes structure resale down via `applyStructureConditionWrite` | `src/farmbench/engine/infrastructure-assets.ts:1275`, `:1281-1287` | source-verified |
| Bin spoilage step | `FAILED_BIN_SPOILAGE_STEP = 0.25`, capped at 2x | `src/farmbench/engine/infrastructure-assets.ts:1157-1200` | source-verified |
| Sale side | `failedStorageSpoilageFactor` consumed by storage/market paths | `src/farmbench/engine/market-system.ts` (import at `:45`) | source-verified (import); consumer path not re-probed |

## Trace

NAV for a fence is condition-priced at the registration basis and takes one extra `repairCostCents` haircut while failed. Storm and flood reduce `conditionPct`, so NAV falls at read without a second pricing path; repair restores it. The failed-bin spoilage step is specific to `grain_bin`/`silo`/`flower_cooler`, so a failed fence correctly does not raise grain spoilage.

The asset NAV write-down is computed at scoring time from persisted condition rather than posted by `applyStructureWeatherDamage` (which posts structure write-downs). That is a consistent single read, though it means the weather function's returned `writeDownCents` does not include assets (see F-06).
