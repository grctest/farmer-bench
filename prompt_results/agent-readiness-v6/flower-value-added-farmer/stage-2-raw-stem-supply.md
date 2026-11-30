# Stage 2 — Raw stem supply (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Cut stems form the raw lot supply; grading and one-time consumption are live.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| harvest raw lot | `harvest_field`, `crop-completion.ts#applyFlowerHarvestCompletion` | source-verified | supported |
| grade / provenance | `flower-quality.ts#flowerHarvestGrade`, `crop-completion.ts:1305-1324` | source-verified | supported |
| process raw lot | `postharvest.ts#processHarvestLot`, `tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | source-verified | supported |
| one-time raw consumption | `storage-logistics.ts#consumeInventoryQuantity` | source-verified | supported |
| raw-input product id alias | `PROCESSING_LINES[*].inputProductId` accepts flower bunch (`value-added-processing.ts:44-188`) | source-verified | supported |

**Trace:** cut → graded `bunch` lot → `consumeInventoryQuantity` at batch start → finished lot minted. No flower raw-input product catalog row is needed because the line accepts the bunch lot directly.

**Verdict: supported (no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `getLotProvenance`, `processValueAddedBatch` (`packaged` arg now passed), `PROCESSING_LINES`, `finishedGoodPriceCentsPerKg`. Historical stage analysis above is retained.
