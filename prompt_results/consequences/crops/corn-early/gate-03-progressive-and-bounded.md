# Gate 3 — Progressive and bounded

**Verdict: Pass** (source-verified; no runtime probe). Yield, stand, disease, moisture and spoilage worsen with exposure under clamps and integer settlement.

Run identity: seed 1 (repeat seeds 2/3), ruleset `standard`, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730 for year-boundary); `realism_v1` for frost-pocket. Evidence: source-verified (no runtime probe).

| Channel | Formula / clamp (source-verified) | Persisted | Exact symbol |
|---|---|---|---|
| Planting-date penalty | `calibratedPlantingYieldFactor('corn_early', janDay)`; calibrated window 105–125, late 126–140 at 0.005/day, 141+ at 0.015/day (`CALIBRATED_PLANTING_WINDOWS.corn_early`); legacy `PLANTING_SLOPES.corn_early` (optimalDay 115, early .004, late .012, minSoil 10) not used when calibrated | `plantingFitness` folded into `yieldPotentialPerAcre` | `timing-curves.ts#calibratedPlantingYieldFactor`, `#calibratedPlantingCropForCrop` |
| Soil-temperature / germination | `calibratedPlantingSoilTempGate` / `soilTemperatureGate`; germination base − coldTolerance×4 | emergence/stand | `timing-curves.ts` |
| Crusting | `crustingEmergenceLossFraction(rain48h, texture)` 20–35% loam/clay_loam above 25 mm/48 h; bounded `crustEmergenceFactor ≥ 0.25` | `crustLossPct`, `emergedPlantsPerAcre` | `timing-curves.ts`, `crop-zones.ts#cropWeatherStress` |
| Frost | `frostKillFactor` slope hardened 12, tender 2.2; hardiness `FROST_CROP_HARDINESS_C` corn/corn_early = +2 °C | `stage: failed` or frost damage pct | `crop-kill-gates.ts#evaluateCropKillGates` |
| Flowering heat | `FLOWERING_HEAT_RULES` corn threshold 32 °C (5–10%/day), kill 38 °C; `floweringHeatGroup` maps corn/corn_early to `{crop:'corn', stage:'VT_R1'}` | `floweringHotDays` | `timing-curves.ts#floweringHeatYieldFactor` |
| Drought / water | `WATER_STRESS_KY` via `waterStressCropIdFor('corn_early') === 'corn'`; `waterStressFactor` legacy advisory; `waterStressKyDiagnostics` | et deficit, yield | `yield.ts#waterStressFactor`, `agronomy.ts#waterStressKyDiagnostics` |
| Disease | `diseaseSeverityYieldFactor(pressure, profile.maxYieldLossPct)`; `gray_leaf_spot` max 0.18; grade drops to US No. 2 when factor < 0.92 | `infectionPressure` → yield factor + grade | `yield.ts#diseaseSeverityYieldFactor`, `crop-completion-harvest.ts` |
| Hail | `hailDamageFactor` | `hailDamagePct` / `deathCause: 'hail'` | `yield.ts#hailDamageFactor` |
| N stress | `nitrogenStressFactor` at VT_R1 (`ratio = soilN/demand`, clamped 0..1) | soil N + yield | `yield.ts#nitrogenStressFactor` |
| Shatter | `standingShatterPct(daysPastMaturity)` accrues every Night once `stage === 'mature'` and `daysStanding > 0`; `shatterLossFactor` harvest curve | `stand.shatterPct` | `phenology.ts`, `timing-curves.ts#shatterLossFactor` |
| Lodging | `lodgingLossFactor` advisory only (`ADVISORY_LOSS_FACTOR_LABELS`); live path `lodgingStressFactor` | advisory alert only | `timing-curves.ts` |
| Wet holding / shrink | `grainNightShrinkLoss` (×1.25 for `storage_sensitive`), `mycotoxinRiskIndex`, `siloHeatingRisk`, `binMixingSpoilageShare`, `binSpoilageLossBu`; `safeStorageMoisture` from inherited corn profile | lot moisture / grade / quantity | `drying.ts`, `storage-logistics.ts`, `market-system.ts` Night |

## Bounds and integer settlement

- Yield potential is bounded by `yieldPotential` (ceiling 195 bu/ac) and `biologicalYieldPerAcre` clamped to `yieldPotentialPerAcre`.
- `COMBINE_HARVEST_CROPS` includes `corn_early`; bushel basis 56 lb (`BUSHEL_LB`) is the same alias as corn.
- Loss factors are clamped fractions (0..1) before integer rounding at settlement.

## Arithmetic examples (source-derived, not probed)

- Late planting on day 146 (May 26) = 146 − 125 = 21 days into the 141+ tier → 0.015 × 21 = 0.315 yield penalty (clamped by the calibrated function).
- Planting on day 155 (Jun 4) is `RMA_CROP_PROFILES.corn_early.finalPlantingDay`; `finalPlantingCoverage` returns `void_uninsured` → `FINAL_PLANTING_VOID_FACTOR = 0.7` applied in `crop-completion.ts`.
- `corn_early` stand with `corn_early_95rm` has `gddTarget = 1150`; full-season `corn` with `corn-95rm` clamps 1250 to 1282.5 (1425 × 0.9); the ~132.5 GDD gap is the earlier-maturity escape (≈8–9 days at ~15 GDD/day).
- Standing 10 days past maturity → `standingShatterPct(10)` used at harvest (`shatterLossFactor`).

## Verdict

Progressive and bounded: Pass. All loss channels are bounded clamps with integer rounding downstream; no runaway accumulation was found in the sampled paths.
