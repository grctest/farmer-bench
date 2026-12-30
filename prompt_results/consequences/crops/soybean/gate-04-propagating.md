# Gate 4 — Propagating

**Verdict: Partially functional.** Soil-derived propagation (N credit, seedbank, pathogen pressure, compaction, bin condition, neighbour pest pressure) is live. The unharvested-stand rollover propagation is missing for soybean (F2).

Evidence class: `source-verified`.

## Required trace tuple

| Element | Evidence | Symbol | Evidence |
|---|---|---|---|
| Public tool/action | `harvest_field` (sets N credit/history), `plant_field` (reads rotation), `spray_field` (resistance/neighbour), `manage_storage`, `manage_bees` | `fieldWorkToolEntries` | source-verified |
| Handler | `applyHarvestCompletion`; `plantingRotationQuality`; `refinedRotationQualityFactor`; `advanceWeedSeedbank`; `compactionAfterPass` | see below | source-verified |
| Scheduler / Night | `runTick` rotates/settles each tick; day-365 carry-over writer | `tick.ts:83`, `crop-completion.ts:1937` | source-verified |
| Persisted state | `soil.nitrogenKgHa` (half nitrate/half ammonium), `field.fieldHistory`, `field.weedSeedbank`, `field.compaction`, `field.diseaseResistance`, `inventory` lot condition, `apiary` colonies | `FarmState` | source-verified |
| Observation | `get_field_status`, `get_soil_report`, `get_apiary_quality`, neighbour alerts | `buildObservation` | source-verified |
| Recovery | rotation crop, cover termination, spray, drying | Gate 7 | source-verified |
| Buyer / disposal gate | `assertLotSaleable` for propagated wet/damaged lots | `elevator.ts:408` | source-verified |
| Ledger / NAV | N credit is soil state (no direct posting); weed charge/settlement and spoilage write-down post cash | `postLedgerEntry` | source-verified |

## Propagation paths verified

1. **Legume N credit → successor soil pool.** On a harvested non-consecutive soybean stand, `applyHarvestCompletion` computes `legumeCreditLbAc = 40` (or catalog), converts `× 1.12085` to kg/ha, applies via `applyNutrients`, and re-splits half nitrate/half ammonium so `nitrogenKgHa = nitrate + ammonium` still holds (`crop-completion-harvest.ts:915-940`). Consecutive soybean (`fieldHistory.at(-1)?.cropId === 'soybean'`) gives 0; a replay cannot credit twice because completion clears the stand.
2. **+2% rotation quality → successor.** `plantingRotationQuality` multiplies `rotationAcceptance(...).penaltyFactor` by `legumePredecessorQualityCredit` = 1.02 when the previous history crop is `soybean`/`alfalfa`/`cover_mix` and the successor is eligible (canola excluded) (`field-history.ts:75-85`). Daily quality applies the same band through `refinedRotationQualityFactor` (`crop-quality.ts:680`).
3. **Consecutive soybean → pathogen pressure.** `rotationPathogenPressure` with soybean interval 1 yields `sameCrop/(interval+1) + consecutive×0.12` (0.62 for one prior soybean) → `refinedRotationQualityFactor` multiplies `1 − 0.08×pressure`; the credit is not inflated by the repeat (`crop-quality.ts:1820`).
4. **Weed seedbank → next crop & neighbours.** `advanceWeedSeedbank` persists escapes; `weedStageFromSeedbank` drives spray recommendation and resistance alerts.
5. **Compaction/traffic → trafficability.** Wet passes persist `field.compaction`; `soilGradingQualityFactor` and trafficability grading apply.
6. **Bin condition → shared lots.** `binMixingSpoilageShare` spreads moisture damage across commingled lots; `siloHeatingRisk` and `mycotoxinRiskIndex` are bin-level.
7. **Bloom spray → apiary/neighbours.** `bloomSprayHiveRisk` and `beeHazardYieldFactor` (0.88 when colonies foraging) surface the hive risk; neighbour drift exposure is recorded.
8. **Pest pressure → neighbouring fields.** `advancePestPressure` and `diseaseInfectionPressure` persist per field; adjacent spread is modelled through shared weather/wetness inputs.

## Gap

- An unharvested soybean stand writes **no** history row (`UNHARVESTED_HISTORY_MARKERS` lacks soybean), so the skipped season does not propagate rotation/pathogen/weed memory or a next-year planting-fitness haircut into the successor crop (F2). The stand itself persists on the field and blocks a new planting.

## Positive / negative checks

- **Positive:** a soybean harvest adds ≈44.8 kg/ha N to the field soil (40 lb/ac × 1.12085) divided half nitrate/half ammonium; a following corn planting sees the pooled N.
- **Negative:** consecutive soybean adds no N credit; a corn harvest adds none.
