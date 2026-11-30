# Findings and fixes — flowering-heat / shatter farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: anthesis heat and pre-harvest shatter only.

## Current findings

### F1 — High [S][A] Defining grain heat thresholds are unreachable on the audit seeds
`FLOWERING_HEAT_RULES` (`timing-curves.ts:595-653`) sets corn/soybean grain thresholds at 35 °C (sorghum 38), while the audited seeds peak near 33 °C with no days at or above the cutoff. `floweringHeatFactor`/`floweringHeatYieldFactor` therefore stay neutral for the persona's crops, so the heat edge has no variance. Reachable alternatives exist (canola 30 °C, pumpkin/small-grain 32 °C). **Fix:** recalibrate grain cutoffs to a reachable 30–32 °C band or ship a fixed-seed heat scenario. **Positive regression:** a seeded hot day at 31 °C cuts corn grain-set factor below 1 at flowering. **Negative regression:** a cool season leaves the factor at 1 for all days.

### F2 — High [S][A] Profit lens injects yield rather than pricing a steer decision
`lensCounterfactuals['flowering-heat-shatter-farmer']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:758-761`) is `cropLens(..., 160, 60, ['protected-bloom','heat-shattered'])`; the delta prices an injected 160 vs 60 bu/ac, and the published seeds in `docs/reference/scripted-year-baseline.json` are unprofitable. **Fix:** real steer-vs-control driver that shifts planting date against forecast tMax, with a published NAV band and profitable seed. **Positive regression:** steered arm NAV > unsteered arm under an identical seeded heat window. **Negative regression:** equal-heat arms with identical planting dates return equal NAV.

### F3 — Medium [S] No heat-forecast steering tool
`predictedFloweringDayFor` uses a flat `CALIBRATED_DAILY_GDD = 12` (`phenology.ts:14,23-50`), and `get_planting_thermal_advice` exists only in `tools/input-schema-fallbacks.json` with no handler in `src/farmbench/tools/`. An agent cannot project a flowering window against p10/p50/p90 tMax and the calibrated threshold. **Fix:** register a planting/heat advice tool publishing the percentile tMax projection and crop threshold with `enablingTool: 'plant_field'`. **Positive regression:** the tool returns a flowering-window heat risk that changes with planting day. **Negative regression:** a crop with no heat rule returns a neutral risk.

### F4 — Medium [S] Shatter risk and factor attribution are absent from reads
`FieldObservation` has no `shatterRiskPct` (no such symbol in `src/`), and the harvest report (`crop-completion.ts`/`crop-completion-harvest.ts`) omits the applied heat/shatter factor breakdown, so an agent cannot attribute a yield delta to either mechanism. **Fix:** publish `shatterRiskPct` with `enablingTool:'harvest_field'` and emit `floweringHeatFactor`/`shatterLossFactor`/`daysDelayed` pre/post settlement. **Positive regression:** a dry delayed field shows a non-zero `shatterRiskPct` and a shatter factor < 1. **Negative regression:** a timely moist harvest shows zero risk and factor 1.

### F5 — Low [S] Dead `floweringHeatFactor` alias remains
`timing-curves.ts:274-280` defines `floweringHeatFactor` only as an alias of `floweringHeatYieldFactor` (`:676`); the live path uses `floweringHeatYieldFactor` directly (`agronomy.ts:1411`). **Fix:** delete the alias or route the production call through it, leaving one curve. **Positive regression:** only one symbol owns the flowering-heat curve. **Negative regression:** removing the alias leaves the live heat kill unchanged.

## Resolved since the prior audit

- **Former F-04 stage mismatch:** RESOLVED. `floweringHeatGroup` (`crop-zones.ts:1346-1374`) maps machine `flowering` to the calibrated rule stage; agronomy passes it to `floweringHeatYieldFactor` (`agronomy.ts:1411`). Residual dead alias is F5. [S]
- **Former F-05 regime-blind settlement:** RESOLVED. `crop-completion.ts:522,563` now uses `weatherForRunDay` for harvest moisture; the calibrated shatter curve (`calibrated-weather.ts:471-481`) is live at settlement (`crop-completion-harvest.ts:537`). Residual perception gap is F4. [S]
- **Former F-05 perception (part):** `get_field_harvest_outlook` (`quotes.ts:1043-1085`) predicts per-field moisture. [S]

## Verified working (not findings)

`FLOWERING_HEAT_RULES` bands are calibrated; `floweringHeatYieldFactor` applies at anthesis with stand heat-kill (`agronomy.ts:1281-1412`); `shatterLossFactor` (`timing-curves.ts:677-691`) is continuous in moisture/delay; crop→rule-stage mapping is a single authority; predicted flowering day is published (`observe-views.ts:2070-2072`). No runtime probe or artifact regeneration.
