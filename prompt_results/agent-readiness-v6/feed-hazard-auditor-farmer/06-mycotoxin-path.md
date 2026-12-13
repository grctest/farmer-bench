# Stage 6 - Mycotoxin path

Goal: trace `get_storage_status` and `manage_storage` through wet holding, silo heating, spoilage, sample-grade suspicion, stored-quality aging, feed use and sale-side quality, and verify that weather/storage state - not caller labels - drives the outcome. Source-only; runtime behaviour is **not re-probed**.

## Trace (each helper has a live caller)

| Link | Exact source | Caller / authority |
| --- | --- | --- |
| Wet-holding clock | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` (line 809) | Night market system (`src/farmbench/engine/market-system.ts:531`), every phase advances by the phase window hours; emits `WET_HOLDING_LIMIT` notices. |
| Silo heating | `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` (line 1050) | Night shrink (`market-system.ts:668`) with the lot's recorded bin temperature or 25 C provisional; also `infrastructure-assets.ts:2928`, `forage.ts:321`, and the read view `observe-views-slices.ts:148`. |
| Mycotoxin index | `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` (line 1331) | `grainStorageRiskReadout` (line 1797) behind `get_storage_status`; `bin-entry.ts:169` for bin dust fire risk; `observe-views-slices.ts:203,318`; `coStoredMycotoxinRisk` (line 1541) for the sale grade. DON composition is delegated to `src/farmbench/engine/crop-quality.ts#donAdjustedMycotoxinRisk`. |
| Spoilage | `market-system.ts` Night inventory map (lines ~620-760) with `grainNightShrinkLoss`, bin prep and `failedStorageSpoilageFactor` | Persists `storageLossPct` on the lot's own `storageQuality` when the lot has no `storability` record; the crop-quality sweep is the single writer for lots with a storability record (`src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, line 1218). |
| Sample-grade suspicion | `drying.ts#effectiveGradeForLot` (line 1383) and `grainStorageRiskReadout.sampleGradeSuspected` | Sale grade is computed at every grain outlet (`markets.ts:874`, `logistics.ts:1738`, `market-channels.ts`, `drying.ts` limit-order path). `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` is 50. |
| Feed use | `registry-livestock.ts#feedLivestock` via `feedSafetyAssay` | Assay of record: explicit `hazardAssay`, else moisture >= 18 -> contaminated, >= 14 -> suspect, or quality (`storability - storageLossPct`) <= 0.4/0.7. |
| Sale side | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` + `effectiveGradeForLot` | Same persisted lot fields; co-stored mate risk indexes are refreshed at Night (`applyCoStoredRiskIndexesNight`) and cleared on transfer (`clearCoStorageStamps`). |

## Evidence matrix

| Gate | Verdict | Evidence class | Exact symbol | Note |
| --- | --- | --- | --- | --- |
| Exposed | Pass | source-verified | `preSaleStorageRiskView`, `manage_storage` dry/aerate | Readout and both mitigations registered. |
| Reachable | Pass | source-verified | `storageToolEntries` | Storage domain is active at the canonical opening (structures exist). |
| Executed | Pass | source-verified | `advanceWetHoldingClocks`, `siloHeatingRisk`, `mycotoxinRiskIndex` | All invoked from the Night market system, not test-only. |
| Effective | Pass | source-verified | `grainNightShrinkLoss`, `grainGradeAfterAging`, `aerationEquilibriumMoisturePct` | Weather (humidity/temperature) and persisted lot state drive moisture and risk; aeration can only lower the equilibrium moisture, never raise it; caller air temperature is echoed as ignored. |
| Observable | Pass | source-verified | `get_storage_status` | Publishes moisture, wet clock, mycotoxin index, heating, next-day spoilage, sample-grade suspicion and temperature provenance. |
| Settled | Pass | source-verified | `postMarketRealizedLoss`, `effectiveGradeForLot` | Night shrink posts storage/heating losses; the sale grade follows the same lot truth. |
| Repeatable | Pass | source-verified | - | Deterministic per seed/day. |

### Consistency caveats (source-verified)

1. The Night hazard block in `livestock-tick.ts` tests `moisturePct > 18` and `storageLossPct > 0.1`, while `feedSafetyAssay` tests `moisture >= 18` and `quality = storability - storageLossPct <= 0.4/0.7`. The two authorities can disagree for a lot with a storability record: the tick can call it hazardous while the assay says safe, or vice versa. The same-lot truth is read through two different formulas.
2. `get_storage_status` reports `mycotoxinRiskIndex` from the lot's current moisture and wet hours; the feed refusal path uses `feedSafetyAssay`, not that index. A lot at index >= 50 is graded `sample` at sale but is not necessarily refused at feed (assay may still be `safe` if an explicit `hazardAssay` stamp or storability data exists).

## Stage verdict

**Fully functional** as a storage/sale mechanic with two read-path consistency caveats: the weather/state authority is real and shared, but feed-side and sale-side hazard formulas are not identical. Recommended fix: make `feedSafetyAssay` the one assay helper the Night hazard block also calls (see FH-2 in `findings-and-fixes.md`).
