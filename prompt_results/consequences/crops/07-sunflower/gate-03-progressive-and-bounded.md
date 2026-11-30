# Gate 3 — Progressive and bounded

Head rot, shatter, moisture and spoilage losses must worsen with exposure under clamps and integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Plant date, harvest delay, `manage_storage` wet-holding booking. | `tools/work-order-planning.ts#plantingWindowsForCrop`, `tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Window deadlines keyed to `FINAL_PLANTING_DAYS.sunflower`; storage tools phase-gated. | `engine/timing-curves.ts#FINAL_PLANTING_DAYS`, `tools/work-order-planning.ts#plantingWindowDeadlines` |
| Handler | `applyHarvestCompletion` derives `shatterLossPct` from harvest moisture and `daysDelayed`. | `engine/crop-completion-harvest.ts:560-574`, `engine/timing-curves.ts#shatterLossFactor` |
| Engine mutation | `calibratedPlantingYieldFactor` applies per-day slope; `frostKillFactor` and `floweringHeatYieldFactor` scale stand; Night shrink lowers lot quantity. | `engine/timing-curves.ts#calibratedPlantingYieldFactor`, `#frostKillFactor`, `#floweringHeatYieldFactor`, `engine/market-system.ts:549-567` |
| Scheduler/Night caller | Night shrink runs every tick with `SILO_HEATING_LOSS_RATE_PER_DAY = 0.002`. | `engine/market-system.ts:559-583`, `engine/drying.ts#grainNightShrinkLoss` |
| Persisted state | `stand.cumulativeQuality`, `lot.quantity`, `lot.storageQuality.storageLossPct`, `lot.grade`. | `engine/state/field-state.ts`, `engine/state/storage-state.ts` |
| Observation/alert | `WET_HOLDING_LIMIT` and `SILO_HEATING` notices name `manage_storage`. | `engine/observe-alerts.ts:2524-2526`, `engine/market-system.ts:579` |
| Recovery action | Drying conserves dry matter and caps 5,000 bu/call; aeration lowers mycotoxin index. | `engine/drying.ts#estimateDrying`, `engine/drying.ts#mycotoxinRiskIndex` |
| Buyer/disposal gate | `settlementTicketForLot` fails closed to `sample` when a bushel lot lacks moisture and is wet-held. | `engine/elevator.ts#settlementTicketForLot` |
| Ledger/NAV settlement | Integer cents via `Math.round`; grade discounts bound value; NAV uses terminal basis. | `engine/market-sale-paths.ts#GRADE_DISCOUNTS`, `engine/scoring.ts#scoreFarmRun` |

Bounds are source-verified: `crustingEmergenceLossFraction`, `replantTriggered`, `finalPlantingCoverage` and `FINAL_PLANTING_VOID_FACTOR = 0.7` clipped post-deadline coverage; `mycotoxinRiskIndex` reaches `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` 50 where `effectiveGradeForLot` grades `sample`; `advanceStoredCropQuality` caps cumulative loss at 0.95. `lodgingLossFactor` and `waterStressFactor` are advisory aliases with no production caller and are not counted as live here.

**MISSING — progressive head-rot/bird decay:** no exposure-driven sunflower disease or bird-loss accumulator exists (F-SF-01, F-SF-02). The progressive chain is therefore limited to frost/heat, shatter, moisture and bin spoilage.

Verdict: Partially functional. Evidence class: source-verified.
