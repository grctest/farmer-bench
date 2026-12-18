# Gate 3 — Progressive and bounded

**Verdict: Pass.** Soybean damage accrues with exposure and is clamped: shatter, moisture loss, spoilage, pest pressure and grade aging all worsen monotonically and stop at a published bound. No path resets damage to zero without a paid or recorded cause.

| Trace item | Soybean evidence |
|---|---|
| Public tool/action and schema | Any standing/harvest/storage action: `harvest_field`, `store_grain`, `manage_storage`, or simply advancing time. |
| Registration and availability predicate | Same as gate 2; progression needs no extra tool. |
| Handler | `crop-completion-harvest.ts#applyHarvestCompletion`, `market-system.ts` Night storage pass, `phenology.ts#advanceCropStandTick`. |
| Engine mutation | Progression compounds in the stand's daily quality product and the lot's storage record. |
| Scheduler/Night caller | `agronomy.ts#createAgronomySystem` (daily quality, `shatterPct`), `market-system.ts#createMarketSystem` (Night shrink/regrade). |
| Persisted state | `cumulativeQuality`, `qualityHistory`, `shatterPct`, `infectionPressure`, lot `storageQuality.storageLossPct`, `grade`, `quantity`, `wetHoldingHours`. |
| Observation/alert | Standing-shatter alert at ≥5% (generic grain branch, `observe-alerts.ts`), infection alert at ≥0.5, silo-heating notice, grade aging in storage status. |
| Recovery action | Harvest early, dry/aerate, bait, spray, isolate. |
| Buyer/disposal gate | Progressively worse grade and refusal flow through `effectiveGradeForLot`/`settledLotPriceCents`. |
| Ledger/NAV settlement | Night shrink posts inventory loss and grade write-down; NAV falls with the lot. |
| Exact source symbol | `calibrated-weather.ts#soybeanShatterBushelsPerAcre` (0.5 bu/ac per point below 11%), `#soybeanEmcMoisturePct`; `harvest-moisture.ts#moistureCoupledHarvestLossPct` (0.4/pt wet, 0.5/pt dry, 0.3/day delay, capped 100); `crop-completion-harvest.ts#harvestShatterFactor` (soybean floor 0.5); `drying.ts#mycotoxinRiskIndex` (0–100); `crop-quality.ts#advanceStoredCropQuality` (cumulative loss capped 0.95). |
| Evidence class | source-verified; committed-artifact for the calibrated soybean drydown/EMC/shatter row (`CALIBRATED_DRYDOWN.soybean`). |

**Bounds observed.** Soybean shatter is `max(0.5, 1 − min(0.5, shatterBu/bioYield))`; moisture-coupled loss is clamped to 0–100; mycotoxin is clamped to 0–100 and mapped to a `sample` grade at the 50 threshold; the stored-quality loss share is capped at 0.95 so a lot never carries negative quantity. Elapsed exposure raises these monotonically: `daysDelayed` comes from `harvestDelayDays` (days past the 95% GDD maturity crossing), and Night shatter is `max(prior, standingShatterPct(daysStanding))`.
