# Gate 4 — Propagating

**Verdict: Partial.** Failure reaches the field itself, the next rotation row and shared bins through real callers; it does not reach the next crop's pathogen pressure for an unharvested winter wheat stand, and there is no unharvested carry-over marker.

## Trace tuple

| Item | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `store_grain`/`manage_storage`, `sell_spot`/`sell_direct`, `scout_field`. |
| Registration and availability predicate | All phase-legal per gate 1; `scout_field` is `*`. |
| Handler | Planting/harvest/storage/sale handlers; `refinedRotationQualityFactor` reads history at planting and at each agronomy tick. |
| Engine mutation | Harvest appends `fieldHistory`/`zoneHistories` rows with yield (`crop-completion-harvest.ts:430-470`; `crop-zones.ts:1435-1485`); unharvested stands append nothing; storage writes lot condition; co-storage stamps mate indexes (`drying.ts:1607-1640`). |
| Scheduler/Night caller | `advanceStoredCropQuality` in the agronomy Night pass (`agronomy.ts:2196`); `applyCoStoredRiskIndexesNight` in the market Night pass (`market-system.ts:755`). |
| Persisted state | `fieldHistory` (4 seasons), `zoneHistories` (4 per zone), field `weedSeedbank`, `herbicideCarryover`, `compaction`, lot `coStoredMateRiskIndexes`, `storageQuality`. |
| Observation/alert | Rotation/weed/carryover alerts via `weedManagementAlerts`; `fieldDecisionProjection`; unharvested alert only for pumpkin/dry bean markers (`observe-alerts.ts:1176-1191`). |
| Recovery action | Crop rotation, tillage/cover termination, bin prep/bait, drying. |
| Buyer/disposal gate | Grade/moisture gates carry the lot truth to the next sale. |
| Ledger/NAV settlement | Rotation penalty prices the next crop's quality; storage loss prices the lot; no separate ledger posting for the carry. |
| Exact source symbols | `withFieldHistory`, `withFieldAndZoneHistory`, `mergeFieldZoneHistoriesToField`, `refinedRotationQualityFactor`, `rotationPathogenPressure`, `ROTATION_PATHOGEN_HOST_GROUPS`, `unharvestedCarryoverFitnessFactor`, `applyCoStoredRiskIndexesNight`. |
| Evidence class | source-verified. |

## Paths checked

1. **Same field / next crop.** A harvested winter wheat season writes a history row at year 1 with its yield. `refinedRotationQualityFactor` reads the last four seasons, so a tight wheat-followed-by-wheat sequence is penalized. `rotationPathogenPressure` groups winter wheat with barley/oats/sorghum/rye/spring wheat (`crop-quality.ts:1652-1677`), so a small-grain successor inherits sorghum/small-grain pressure. **Works.**
2. **Unharvested stand.** No yield row is written, so there is nothing for the rotation memory to read. `unharvestedCarryoverFitnessFactor` only considers crops in `UNHARVESTED_HISTORY_MARKERS` (pumpkin, dry bean) and winter wheat is not in it (`field-history.ts:689-693, 745-777`). Moreover, the live engine writes no planting rows at all: `withPlantingHistoryQuality` (the only writer of a no-yield row) is exported with **no caller** (`field-history.ts:663-679`). The prior-season marker alert is therefore dead for every crop in a fresh run. **Does not propagate.**
3. **Corn successor.** `ROTATION_PATHOGEN_HOST_GROUPS` has no `corn` entry, so `rotationPathogenPressure(history, 'corn')` treats only corn rows as hosts; a preceding wheat raises no corn pathogen pressure through this helper. The harvested wheat's residue remains in `field.residueKgHa` and is read by the soil/tillage processes, and the mulch-before-cultivate bonus reads `lastMulchYearIndex`/`lastTillageYearIndex` at the next planting (`crop-completion.ts:985-1014`); `mulchCarryStateForField` is observation-only (`observe-alerts.ts:1210`). The prompt's expected wheat→corn pathogen coupling is **not implemented** beyond generic rotation interval/consecutive rules. **Partial / gap.**
4. **Shared bins and machines.** Co-stored lots inherit a capped contagion uplift (`0.25 × peak`, cap `25` points, `drying.ts:1481-1532`); a wet wheat lot heats its bin mates and moving it out for `500 ¢` removes the uplift. Combine/truck capacity is shared through the scheduler, and a `BIN_FULL` harvest queues with the stand intact (`crop-completion-harvest.ts:701-737`). **Works.**
5. **Straw buyer.** The straw lot enters the same inventory as grain; livestock bedding consumes it and `sell_bulk_lot` can sell it (see gate 8). **Works, with a two-authority caveat.**

## Verdict

The propagation that exists is real state-to-state propagation through the rotation, bin and market helpers. The unharvested-stand path does not propagate at all, and winter wheat is outside the only carry-over marker table even if a planting row were written.
