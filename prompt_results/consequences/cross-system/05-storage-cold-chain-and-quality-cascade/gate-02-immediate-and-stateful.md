# Gate 2 - Immediate and stateful

**Verdict: PASS**

- Evidence class: source-verified.
- Persisted fields: `src/farmbench/engine/state/storage-state.ts#InventoryLotState` (`wetHoldingHours`, `wetHoldingLimitHours`, `moisturePct`, `grade`, `qualityGrade`, `grainTemperatureC`, `heatDamageApplied`, `storageQuality`, `lotHoldUntilTick`, `foragePriceFactor`, `sourceHerdId`, `origin`).
- Writers: `src/farmbench/engine/storage-logistics.ts#withAerationMetadata`, `#transferGrainLot`, `#advanceWetHoldingClocks`; `src/farmbench/engine/drying.ts#dryGrainLot`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`; `src/farmbench/engine/postharvest.ts#advancePostharvestNight`; `src/farmbench/engine/forage.ts#advanceForageNight`; `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage`.
- Invariants bound lot fields on read: `src/farmbench/engine/state/invariants.ts` (wet-holding hours, lot hold tick).
- The first effect is a lot-state change, not a notice.
