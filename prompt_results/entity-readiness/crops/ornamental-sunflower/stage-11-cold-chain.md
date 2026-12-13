# Stage 11 — Cold chain: ideal conditions, decay by condition, decay-to-price

**Stage question:** Is there a bunch-denominated cooler with holding temp/RH, a hard cooling gate at cut, nightly stem decay, and does decay reach price?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Cooler asset and spec | `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `#FLOWER_COOLER_BUILD_SPEC` | source-verified | confirmed |
| Hard cooling gate at cut | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (`flowerCoolingGate`, queue on failure) | source-verified | confirmed |
| Capacity checked at cut | not checked (capacity gate only in `hold_flowers`/observation) | source-verified | **OS-02 (Medium)** |
| Lot linked at cut | no `storageStructureId` in the minted lot | source-verified | **OS-02** |
| `hold_flowers` binds capacity + structure | `src/farmbench/tools/registry/storage.ts` ~1770-1810 | source-verified | confirmed |
| Nightly decay | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` → `#advanceFlowerQuality` | source-verified | confirmed |
| Decay uses cooler conditions when linked | `crop-quality.ts` ~1250-1290 | source-verified | confirmed |
| Failed cooler forces cull | `#flowerLotHoldingFailed`, `#flowerCoolerSpoilageFactor` | source-verified | confirmed |
| Decay reaches sale price | `settleFloristDemand` → `settledLotPriceCents(grade)` | source-verified | confirmed |
| Oilseed silo-heating rules not applied | ornamental handling class branches before bin logic | source-verified | confirmed |

## Trace

Cut → cooling gate → lot with stamped holding conditions → Night decay → florist settlement at persisted grade.

## Gaps

- OS-02: capacity/physical link missing at cut.
