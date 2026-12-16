# Gate 7 - Recoverable at real cost

**Verdict: PASS**

- Evidence class: source-verified.
- Paid recovery: `src/farmbench/engine/drying.ts#dryGrainLot` (energy/fuel behind `#dryerBatchOnceKey`), `#aerateGrainLot`, `src/farmbench/engine/storage-logistics.ts#baitStoragePests` (4,000 cents), `src/farmbench/engine/postharvest.ts#processHarvestLot` (labour), `#disposeExpiredGradedLot` (posted disposal), `src/farmbench/engine/infrastructure-assets.ts` cooler repair.
- Bounded gain: drying conserves dry matter (`output = qty*(100-m)/(100-target)`), `#MAX_DRYER_BUSHELS_PER_CALL` caps a window, and a partial capacity pass haircuts heat damage only on accepted bushels.
- History retained: heat damage stamp, lower grade after drying than a never-wet comparator, pest contamination flags cleared only by baiting.
- Once-only: drying fee/fuel keyed; disposal once-keyed (committed-artifact).
