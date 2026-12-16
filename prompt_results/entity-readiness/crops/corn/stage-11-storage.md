# Stage 11 - Storage: ideal conditions, rot by condition, spoilage-to-price

Verdict: **fully functional**. Evidence class: source-verified (no runtime probe).

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `manage_storage` actions and storage desk |
| Reachable | pass | structure capacity, cash, dryer and bin prep |
| Executed | pass | Night shrink, pest, heating and wet-holding passes |
| Effective | pass | spoilage reduces quantity/grade and the sale quote |
| Observable | pass | storage status, risk lots and heating estimate |
| Settled | pass | write-downs post cash-neutral to losses/inventory |
| Repeatable | pass | transfer preserves quality record |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Safe-storage moisture | `src/farmbench/engine/drying.ts#safeStorageMoisture` | source-verified |
| Dry-matter-conserving drying | `src/farmbench/engine/drying.ts#estimateDrying` | source-verified |
| Batch fuel | `src/farmbench/engine/drying.ts#dryerBatchFuelGallons` | source-verified |
| Mycotoxin index -> sample grade | `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `#effectiveGradeForLot` | source-verified |
| Silo heating risk | `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` | source-verified |
| Bin mixing spoilage | `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` | source-verified |
| Bin prep multipliers 0.6/0.45/1.0 | `src/farmbench/engine/storage-logistics.ts#BIN_PREP_MULTIPLIER_PREPPED` | source-verified |
| Confined-space entry gate | `src/farmbench/engine/drying.ts#binEntryAllowed` | source-verified |
| Stored quality feeds settlement | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |

## Findings

None open at this stage beyond CR-01 provenance.
