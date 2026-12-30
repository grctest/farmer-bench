# Gate 3 — Progressive and bounded

**Verdict: Fully functional (with the frost-gate exception in F1).** Pod loss, shatter, moisture, spoilage and pest pressure worsen with exposure; every factor is clamped and settles in bounded integer bushels.

Evidence class: `source-verified`. All magnitudes below are source-derived arithmetic.

## Required trace tuple

| Element | Evidence | Symbol | Evidence |
|---|---|---|---|
| Public tool/action | Repeated `harvest_field` delay, `spray_field`, `store_grain`, `manage_storage`, Night ticks | `fieldWorkToolEntries`, `storageToolEntries` | source-verified |
| Handler / engine | `harvestShatterFactor`, `standingShatterPct`, `grainNightShrinkLoss`, `advanceWetHoldingClocks`, `binSpoilageLossBu`, `advancePestPressure`, `diseaseInfectionPressure` | see below | source-verified |
| Scheduler / Night | `runTick` advances every phase; Night storage and spoilage clocks | `tick.ts:83` | source-verified |
| Persisted state | `stand.shatterPct`, `stand.infectionPressure`, `lot.moisturePct`, `lot.wetHoldingHours`, `lot.storageQuality`, `soil.weedSeedbank` | `FarmState` | source-verified |
| Observation | `crop:standing_shatter`, `crop:infection`, `storage:aeration` alerts | `observe-alerts.ts` | source-verified |
| Recovery | early harvest, spray, dry/aerate | Gate 7 | source-verified |
| Valuation | `settledLotPriceCents`, `GRADE_DISCOUNTS`, `grainGradeAfterDrying`, `grainGradeAfterStorageDays` | `market-sale-paths.ts:645`, `grade-discounts.ts:15` | source-verified |
| Ledger / NAV | spoilage write-down and drying cost posted at Night/sale | `postLedgerEntry` | source-verified |

## Bounded curves exercised for soybean

- **Standing shatter:** `standingShatterPct(daysStanding)` = `1 − shatterLossFactor(20, daysStanding)`; base rate 0.004/day with moisture 20% (`timing-curves.ts:727`). Applied to a mature stand nightly (`phenology.ts:860`) and read by the shatter alert at ≥5%.
- **Harvest shatter (soybean-specific):** `harvestShatterFactor` uses `soybeanShatterBushelsPerAcre(moisturePct)` = 0.5 bu/ac per point below 11.0% moisture, floored at a 0.5 factor (`crop-completion-harvest.ts:451`, `calibrated-weather.ts:570`).
- **Moisture-coupled harvest loss:** `moistureCoupledHarvestLossPct` = base + 0.4×(moisture−safe) + 0.5×(dryShatter−moisture) + 0.3×daysDelayed, clamped 0–100 (`harvest-moisture.ts:378`).
- **Combine damage:** `combineLossFromSettings` prices bad cylinder/fan/speed settings into `crackedGrainPct` and `dockageCentsPerBu` (`harvest.ts:361`).
- **Field rewet/EMC:** `estimateFieldHarvestMoisturePct` and `soybeanEmcMoisturePct` track drydown and rewet toward the field ceiling (`harvest-moisture.ts:30`, `calibrated-weather.ts:552`).
- **Storage shrink & spoilage:** `grainNightShrinkLoss` (open-air / wet holding / neglected bin), `binMixingSpoilageShare` (moisture spread >2% → up to 25%), `siloHeatingRisk` (`moisture>15% & temp>15 °C & hours>12` for oilseed), `mycotoxinRiskIndex` 0–100, `binSpoilageLossBu`.
- **Pests/disease:** `advancePestPressure` and `diseaseInfectionPressure` require thermal time plus canopy wetness/inoculum; `pestSettledValueFactor` settles grade/value.
- **Weed seedbank:** `advanceWeedSeedbank` grows escapes; `weedStageFromSeedbank` maps to stage; `mechanicalSeedbankAfter` bounds mechanical control.
- **Water stress:** `etDeficitYieldFactor` = `1 − Ky × (1 − ETa/ETm)` with Ky 1.1 at R3–R5 (pod fill) vs 0.85 overall, floored at 0.
- **Soil N loss:** `dailyDenitrificationLossKgHa` on saturated fields; compaction via `compactionUplift`/`compactionAfterPass`.

## Boundedness proof

- All yield/value factors clamp to `[0,1]` (or a documented floor such as shatter 0.5, rotation 0.72–1.05).
- Bushel quantities are integer-quantized in inventory lots; losses cannot exceed `lot.quantity` (settlement clamps at 0).
- Each exposure dimension is monotone in its input (`daysStanding`, `daysDelayed`, `moisture − safe`, `hours`), so repeated delay cannot oscillate.

## Positive / negative checks

- **Positive:** a mature soybean stand left 15 days past maturity shows `shatterPct > 0`, fires `crop:standing_shatter`, and harvests fewer bushels at the same truth.
- **Negative:** a stand harvested at optimal moisture with correct combine settings shows no shatter or cracked-grain line.
