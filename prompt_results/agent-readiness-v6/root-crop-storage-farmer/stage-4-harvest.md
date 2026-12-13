# Stage 4 - Harvest

Harvesting root crops into graded lots with blight/cure/sugar-beet quality, damage, tare and root units attached to the exact lot. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `harvest_field` registered once in the field-work group | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | source-verified | Pass |
| Reachable | Harvest order binds qualified machine/operator resources or returns an activation hint | `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` | source-verified | Pass |
| Executed | Harvest completion routes through `applyCropWorkOrderCompletion` into lot creation | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | source-verified | Pass |
| Lot creation | `harvestToInventory` builds the inventory lot (product, unit, quantity, value, grade, quality) from the harvest input | `src/farmbench/engine/harvest.ts#harvestToInventory` | source-verified | Pass |
| Potato quality | Blight quality from pressure, cure outcome from temperature/humidity/duration, and the harvest quality overlay are applied at harvest | `crop-quality.ts#potatoBlightQuality`, `#potatoCureOutcome`, `#harvestQualityOverlay`; `src/farmbench/engine/crop-completion-harvest.ts:668` | source-verified | Pass |
| Sugar-beet quality | Sucrose/tare-derived grade and value factor; measured bands, no caller labels | `crop-quality.ts#sugarBeetQuality`, `#sugarBeetGradeForMeasuredQuality`, `#sugarBeetValueFactorForMeasuredQuality` | source-verified | Pass |
| Grade | Harvest grade resolves worst-of across quality sources through `harvestGradeForCrop` | `crop-quality.ts#harvestGradeForCrop`; `crop-completion-harvest.ts:1344` | source-verified | Pass |
| Storage record | Harvest stamps `storageQuality` (crop id, handling class, stored date, storability, curing days) onto the lot at `crop-completion-harvest.ts:1488` | `src/farmbench/engine/state/storage-state.ts` (storage quality shape) | source-verified | Pass |
| Root units | Lot unit stays a root weight unit (`cwt`, `t`, `short_ton`); conversions use 60 lb/bu equivalent only for overflow display | `src/farmbench/engine/storage-logistics.ts#rootQuantityCwt`; `#rootCwtToBuEquivalent` | source-verified | Pass |
| Damage/rock | Stone damage and rock ingestion post repair costs stamped to the field; machine condition is reduced through the canonical condition seam | `crop-completion-harvest.ts:265-360` | source-verified | Pass |
| Settled | Harvest summary invariants keep the year recap unique, ordered and money-reconciled | `src/farmbench/engine/harvest-summary.ts#assertHarvestSummaryState` | source-verified | Pass |

## Notes

- Quality is attached to the lot the harvest actually created, not to a separate advisory object (source-verified).
- Root lots carry weight units throughout harvest; no bushel conversion is written to the lot (source-verified).
