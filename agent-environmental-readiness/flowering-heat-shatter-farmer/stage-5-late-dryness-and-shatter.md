# Stage 5 — Late dryness and shatter

The persona watches late-season dryness because standing grain should shatter before harvest. A harvest-time loss is genuinely applied, so late dry weather does reduce bushels — but it comes from a generic moisture/delay formula, not from the documented stage-specific shatter factor or the calibrated 0.5 bu/ac rule, and nothing warns the agent before the loss is locked in.

## What works

- `shatterLossFactor(moisturePct, daysDelayed)` (`src/farmbench/engine/timing-curves.ts:477-492`) is implemented: neutral at zero days delay, then a dryness-scaled daily loss (`0.004 + dryness × 0.01`) with dryness measured below 20 % moisture. It is referenced by `scripts/calibration-report.ts:475`.
- A calibrated soybean rule exists with realistic magnitude and threshold: `shatterBuPerAcrePerPctBelow: 0.5`, `shatterThresholdMoisturePct: 11.0` (`src/farmbench/engine/calibrated-weather.ts:355-365`), implemented by `soybeanShatterBushelsPerAcre` (`:414-424`) and re-exported from `src/farmbench/engine/harvest-moisture.ts:7`. [[lat.md/crop-operations#Valuation and moisture]]
- **A real loss is applied at harvest.** `moistureCoupledHarvestLossPct` (`harvest-moisture.ts:226-255`) returns percentage-point loss from wet penalty, over-dry `dryPenalty = max(0, 12 - moisture) × 0.5` (`:248-249`) and `daysDelayed × 0.3` (`:250`); `daysDelayed` is real "days since maturity" (`crop-completion.ts:342-351`) and the loss reduces `harvestedYieldPerAcre` (`:801-818`). So late harvest in dry conditions does cut standing crop. [[lat.md/crops#Yield and harvest]]

## What is broken or missing for an AI agent

- **`shatterLossFactor` is dead in the season.** No production caller applies it (only `scripts/calibration-report.ts:475`). The documented "0–1 multiplier" in [[lat.md/crops#Planting timing and weather losses]] never reaches a stand or a harvest.
- **The calibrated shatter rule is dead too.** `soybeanShatterBushelsPerAcre` is re-exported but never called; `soybeanEmcMoisturePct` and `calibratedDrydownRatePctPerDay` (`calibrated-weather.ts:369-411`) likewise have no production caller. The live `DRY_SHATTER_MOISTURE_PCT = 12` (`crop-completion.ts:97`) does not match the calibrated 11 % threshold, and the live loss is a generic percentage rather than 0.5 bu/ac.
- **No pre-harvest shatter readout.** `FieldObservation` (`observe.ts:172-190`) has no `grainMoisturePct`, `daysPastMaturity` or `shatterRiskPct`; moisture is estimated inside `estimateHarvestMoisture` (`crop-completion.ts:353-...`) only when the harvest order completes. The agent cannot see dryness risk accruing while the crop stands. [[lat.md/tools#Observations]]
- **No alert or enabling tool.** `buildObservation` (`observe.ts:885-969`) has no shatter/drydown alert source, and no tool publishes `get_shatter_status`; the first signal is a smaller-than-expected harvest result. [[lat.md/tool-catalog#Observation and memory]]
- **The drydown regime is uncalibrated in practice.** Live moisture uses catalog `field_drydown_rate_pct_per_day`/`field_rewet_pct_per_mm` (`crop-completion.ts:366-382`), not `CALIBRATED_DRYDOWN`; the documented VPD/EMC bands (`calibrated-weather.ts:345-366`) are band-test data only.

## How to fix

- Wire one canonical shatter path: call `shatterLossFactor` (or the calibrated `soybeanShatterBushelsPerAcre` converted to a fraction) from the harvest settlement in `crop-completion.ts:802-818`, replacing or composing with the generic `dryPenalty`; keep `DRY_SHATTER_MOISTURE_PCT` consistent with `CALIBRATED_DRYDOWN.soybean.shatterThresholdMoisturePct`.
- In the nightly agronomy pass, derive an estimated grain moisture from days past maturity + forecast drydown (`calibratedDrydownRatePctPerDay`/`soybeanEmcMoisturePct`) and persist bounded `grainMoistureEstimatePct`, `daysPastMaturity` and `shatterRiskPct` on the field seam.
- Publish those fields in `FieldObservation` (`observe.ts:172-190`) and add a `shatterAlerts()` source to `buildObservation` (`:935-969`) with `enablingTool: 'harvest_field'`, so dryness risk surfaces before harvest is committed. Add a seeded test that a delayed dry harvest yields fewer bushels than a timely one through the canonical curve.

## Evidence

Source-verified: `timing-curves.ts:477-492`; `scripts/calibration-report.ts:475`; `calibrated-weather.ts:345-366,369-424`; `harvest-moisture.ts:7,226-255`; `crop-completion.ts:97,342-382,801-818`; `observe.ts:172-190,885-969`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
