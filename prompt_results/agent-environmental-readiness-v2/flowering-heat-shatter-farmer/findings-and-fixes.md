# Findings and fixes — flowering-heat / shatter farmer (current re-run)

Re-audit against current `src/`, `lat.md/` and the committed reference artifact. Evidence: **[S] source-verified**, **[R] runtime-probed** (Node 26 type-stripping), **[A] committed-artifact**. No live provider; no source/`lat.md/`/golden/reference changes.

## Verdict

Six stale findings re-verified: four OPEN, two now PARTIAL (F-04 stage mismatch resolved via a crop→rule-stage mapping; F-05 perception improved via a new field harvest-outlook tool). Heat/shatter factors are real and applied, but the defining anthesis heat never occurs on the audited seeds and profit is an injected-yield proxy.

## Summary table

| ID | Severity | Finding | Status | Evidence |
|---|---|---|---|---|
| F-01 | Critical | Flowering-heat thresholds unreachable | OPEN | [R][S] |
| F-03 | High | Proxy counterfactual / no profit floor | OPEN | [A][S] |
| F-02 | High | No heat-forecast steering tool | OPEN | [S] |
| F-04 | Medium-High→Low | Stage mismatch RESOLVED; dead curve remains | PARTIAL | [S] |
| F-05 | Medium-High→Medium | Shatter perception improved; settlement still regime-blind | PARTIAL | [S] |
| F-06 | Medium | No heat/shatter factor breakdown | OPEN | [S] |

### F-01 — Thresholds unreachable
[R] Seeds 1/2/3 max tMax 32.8/33.2/33.6 °C (seed-1 day 129), 23 days ≥30, 3 ≥32, 0 ≥33/35; `floweringHeatFactor(32.8,3)=1`, `(35,3)=1`. [S] `FLOWERING_HEAT_RULES` corn/soybean 35 °C, sunflower 36, sorghum 38 (`timing-curves.ts:595-653`); canola 30 and pumpkin/small-grain 32 are reachable (probe canola 31 °C → 0.92).
**Fix:** recalibrate grain thresholds to reachable bands or add a fixed-seed heat scenario.

### F-03 — Proxy profit
`cropLens('flowering-heat-shatter-farmer', …, 160, 60, …)` (`lifecycle-drivers-environmental.ts:758-761`); artifact seed 3 delta 1,600,000, `pass:true`; seeds 1/2/3 `profitable:false`. [A][S]
**Fix:** real steer-vs-control driver, NAV band and profitable seed.

### F-02 — No steering tool
`predictedFloweringDayFor` uses flat `CALIBRATED_DAILY_GDD = 12` (`phenology.ts:14,23-50`); `get_planting_thermal_advice` phantom; no tMax percentile projection. [S]
**Fix:** register a planting/heat tool with p10/p50/p90 tMax and the crop threshold.

### F-04 — Partial: stage mismatch resolved, dead curve remains
RESOLVED: `floweringHeatGroup` (`crop-zones.ts:1346-1374`) maps machine `flowering` → rule stage; agronomy passes it to `floweringHeatYieldFactor` (`agronomy.ts:1281-1307`). [S] OPEN (Low): `floweringHeatFactor` (`timing-curves.ts:269-280`) has no production caller. [S]
**Fix:** delete or unify the dead helper.

### F-05 — Partial: perception improved
NEW [S]: `get_field_harvest_outlook` predicts field moisture (`quotes.ts:1043-1085`). OPEN [S]: settlement moisture uses `dailyWeather` (`crop-completion.ts:515,549`), not `weatherForRunDay`; no `shatterRiskPct` in `FieldObservation`.
**Fix:** regime-aware drydown + publish projected moisture/risk.

### F-06 — No factor breakdown
Harvest report (`crop-completion.ts`) omits heat/shatter factors. [S]
**Fix:** publish both factors pre/post settlement.

## Previously reported — now resolved (verified)

`floweringHeatYieldFactor` applied at flowering with stand heat-kill (`agronomy.ts:1281-1307,1386-1397`); `shatterLossFactor` at settlement (`crop-completion-harvest.ts:537`) with a calibrated soybean curve (`calibrated-weather.ts:471-481`); predicted flowering day published (`observe-views.ts:2070-2072`). [S]

## Confirmed working (not findings)

`FLOWERING_HEAT_RULES` calibrated bands [S]; `shatterLossFactor` continuous in moisture/delay [S][R]; crop→rule-stage mapping single authority [S]; heat-kill mutates stand to `failed` with `deathCause: 'heat'` [S].

## Recommended fix order

F-01 → F-03 → F-02 → F-04/F-05/F-06.
