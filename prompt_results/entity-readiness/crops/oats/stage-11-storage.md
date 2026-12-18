# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price (oats)

**Stage result: fully functional.**
Persona: seed `1`, `realism_v1`, `standard`, 365 d. Source-verified; runtime not re-probed.

## Complete trace

| Gate | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `manage_storage` (bin prep, store, dry, aerate, transfer), `get_storage_status` publishes grain temperature basis and intake rules; `get_field_status` publishes mould/moisture notes. | `tools/registry/storage.ts#storageToolEntries`, `#storageIntakeRuleReadout`; `observability.ts` ~1836; `drying.ts#binEntryAllowed` | source-verified |
| Reachable | Bin entry is capacity-gated (`storageCapacityAvailable`), safety-gated for humans (`binEntryAllowed` confined-space procedure), distinct from produce intake; fresh prep 180 days with multipliers 0.6 prepped / 0.45 baited / 1.0 unprepped. | `storage-logistics.ts#storageCapacityAvailable`, `#binPrepSpoilageMultiplier`, `#BIN_PREP_MULTIPLIER_PREPPED/BAITED`; `drying.ts#binEntryAllowed` | source-verified |
| Executed | Night runs wet-holding clocks, silo-heating risk, bin-mix spread, `grainNightShrinkLoss`, heating loss, `grainGradeAfterStorageDays`, `advanceStoredCropQuality`, `applyCoStoredRiskIndexesNight`. | `market-system.ts` 528, 622–683, 755; `storage-logistics.ts#advanceWetHoldingClocks`, `#siloHeatingRisk`, `#binMixingSpoilageShare`; `drying.ts#grainNightShrinkLoss`; `crop-quality.ts#grainGradeAfterStorageDays`, `#advanceStoredCropQuality` | source-verified |
| Effective | Oats rot driver is real: `mycotoxinCoefficientForProfile` multiplies by `min(1.6, 50/32)` for the 32 lb/bu profile; `siloHeatingRisk` fires above ~20% moisture and 20 °C; `binMixingSpoilageShare` spreads damage over >2 moisture-point spread. | `drying.ts#mycotoxinCoefficientForProfile` 1301–1320, `#MYCOTOXIN_RISK_COEFFICIENT`, `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD=50`, `#effectiveGradeForLot`; `storage-logistics.ts#binMixingSpoilageShare` | source-verified |
| Effective | Safe band 12–13% (ideal 12.5–13%) and 16% severe gate from the oats profile; `safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `aerationEquilibriumMoisturePct` are live and dry-matter conserving. | `grain-handling.json#oats`; `drying.ts#safeStorageMoisture`, `#estimateDrying`, `#planDryerBatch`, `#aerationEquilibriumMoisturePct`; `storage.ts` 1288/2209/2270 | source-verified |
| Effective | Heat damage only above the stated temperature; `MAX_DRYER_BUSHELS_PER_CALL = 5000` caps a window; aeration can only lower moisture; co-stored wet lot contagion removable by isolation. | `drying.ts#MAX_DRYER_BUSHELS_PER_CALL` (379), `#cropHeatDamageShare`, `#coStoredContagionUplift`, `#CO_STORAGE_ISOLATION_COST_CENTS`; `crop-operations.md` documented path | source-verified |
| Effective | Spoilage reaches sale price through persisted lot quality: `effectiveGradeForLot` + `settledLotPriceCents` use the same lot record, so a badly stored lot earns less at **every** outlet. | `drying.ts#effectiveGradeForLot`; `crop-operations.md` "Storage quality is one persisted record on the lot"; `market-sale-paths.ts#lotQualityPricingInputs` | source-verified |
| Observable / recoverable | `get_storage_status` publishes grain temperature (lot stamp or provisional assumption, never air temp), intake rules, heating/mould risk with enabling tools; notices name `dry_batch`/`manage_storage`. | `observability.ts#PROVISIONAL_WARM_GRAIN_TEMP_C`; `crop-operations.md` ~33; `market-system.ts` WET_HOLDING_LIMIT notice 537–546 | source-verified |
| Settled / durable | Night shrink posts balanced inventory/value write-downs once per lot/day; invariants reject duplicate ids and unsafe quantities; NAV includes surviving lots. | `market-system.ts` 683–755; `state/invariants.ts#assertStateInvariants`; `scoring.ts#computeNav` | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| 12–13% safe / 12.5–13% ideal / 16% severe / 32 lb/bu | source-verified | `grain-handling.json#oats` |
| Night rot functions have live callers | source-verified | `market-system.ts`, `drying.ts`, `storage-logistics.ts`, `crop-quality.ts` |
| mould/high-airflow is a real quality driver | source-verified | `drying.ts#mycotoxinCoefficientForProfile` (50/32 factor) |
| 32 lb/bu drives shrink/spoilage math | source-verified | `drying.ts#grainHandlingCropIdFor`, profile lookup |
| drying conserves dry matter; heat damage bounded | source-verified | `drying.ts#estimateDrying`, `#cropHeatDamageShare` |
| bin-entry safety gate exists | source-verified | `drying.ts#binEntryAllowed` vs `storageCapacityAvailable` |
| spoilage feeds sale price at every outlet | source-verified | `effectiveGradeForLot`, `settledLotPriceCents` |

## Notes

No storage defect found for oats; the mould-risk note in the catalog is backed by the
32 lb/bu mould coefficient and live Night spoilage, not documentation alone.
