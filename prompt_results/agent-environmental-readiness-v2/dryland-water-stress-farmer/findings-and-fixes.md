# Findings and fixes — dryland water-stress farmer

Source-first v2 re-audit. `[source-verified]` = file/symbol evidence opened in the current tree; `[runtime-probed]` = probes I actually ran with Node 26 type-stripping (no `bun` binary). No live provider, no source/`lat.md/`/golden/reference changes.

## Summary table

| ID | Severity | Finding | Stages |
|---|---|---|---|
| W-01 | **Critical** | No drought event fires on seed `"1"` (catalog roll probe), so the 1.5× ETm and rain suppression branches never execute. | 3, 5, 7 |
| W-02 | **High** | Lens counterfactual is a soil N/P/K injection, not a water-stress decision; all three seeds unprofitable. | 7 |
| W-03 | **High** | ET demand is generic temperature-derived ET0 with no crop coefficient/stage weighting on the demand side. | 1, 3 |
| W-04 | Medium-High | `irrigated` argument of `etWaterQualityFactor` is inert; rainfed isolation is not enforced. | 5 |
| W-05 | Medium | Infiltration uses a flat 50 mm cap in the live flux; texture capacity is not passed `hours`. | 2 |
| W-06 | Medium | Unmapped crop/stage silently falls back to Ky `overall`; numeric Ky not observed. | 4, 6 |
| W-07 | Medium | ET flux terms and dry-spell outlook absent from observation; no water-stress alerts. | 1, 2 |

## W-01 — Critical — drought never fires on the example seed

- **Evidence [runtime-probed]:** Replicating `createEventSystem` (`events.ts:305-345`) for seed `"1"` with `uniform(seed,'events',day,rngPhaseCoordinate(0,phase,'event',id),0) < 1-(1-p)^(1/1460)` gave 0 triggers for drought (p=0.12, `catalog/data/events/events.json`), frost, hail, heat_wave, flood, pest_outbreak and cold_snap; seed `"2"` gave one heat_wave at day 50. [source-verified] `agronomy.ts:1437` applies `et0 × (drought ? 1.5 : 1)` and `agronomy-field-weather.ts:252` zeroes rain under drought.
- **Why it blocks:** the persona's defining dry spell is dormant, so the stage-weighted drought edge cannot be exercised or rewarded.
- **Fix:** add a seeded drought scenario/`arm_drought` tool or a run-config extreme pack; assert the field flux sees `drought === true` on the audit seed.

## W-02 — High — proxy counterfactual and no profit floor

- **Evidence [runtime-probed from artifact]:** seed 1 −20,105,289¢, seed 2 −26,548,381¢, seed 3 −13,077,812¢, all `profitable:false`. [source-verified] `lifecycle-drivers-environmental.ts:748-754` uses `soilLens('dryland-water-stress-farmer', 'soil.N/P/K + organic matter', FERTILE, DEPLETED)` → `soilTransform:257-264` patches only N/P/K; `deltaCents 142,479` is a fertility response.
- **Fix:** real ET/Ky counterfactual with paired drought/control arms and a fixed-seed profitability floor.

## W-03 — High — ET demand is crop-agnostic

- **Evidence [source-verified]:** `weather.ts#dailyWeather:354` sets `et0Mm = max(0.5,(tMean+10)/5+0.5·u1)`; `agronomy.ts:1437` uses that ET0 directly as ETm potential with no `Kc(stage)`; `yield.ts#WATER_STRESS_KY` weights only the yield response, not demand.
- **Fix:** derive ETm from `et0 × cropCoefficient(cropId, stage)` with published bands; keep ungated legacy runs byte-identical.

## W-04 — Medium-High — irrigation flag inert

- **Evidence [source-verified]:** `etWaterQualityFactor` declares `irrigated?: boolean` (`agronomy.ts:149`) but never references it; caller passes it from `state.water.irrigationEvents` (`:1438-1442`).
- **Fix:** consume the flag or delete it; add a rainfed-vs-irrigated counterfactual so isolation is proven rather than assumed.

## W-05 — Medium — flat infiltration cap

- **Evidence [source-verified]:** `soil.ts:501-508`: `infiltrationCapacityMm(texture, OM) * hours` only when `hours !== undefined`, otherwise a flat `50`; `agronomy-field-weather.ts:266-272` omits `hours`.
- **Fix:** pass `hours: 0.25` (or the phase fraction) from the settlement so the published texture capacity governs infiltration.

## W-06 — Medium — silent Ky fallback

- **Evidence [source-verified]:** `waterStressStageFor` returns `undefined` for unmapped stages (`yield.ts:240-276`); `kyForCropStage` falls back to `overall` (`:288-289`); telemetry prints `'overall'` (`agronomy.ts:1477`) without noting fallback.
- **Fix:** publish numeric Ky and an explicit `kyStageFallback` flag; add named band tests for mapped vs unmapped stages.

## W-07 — Medium — perception gaps

- **Evidence [source-verified]:** `FieldObservation:702-824` has `soilWaterMm`, rain accumulators, `etDeficitFactor`, `waterStressKyStage` but not ETa/ETm/demand or a multi-day dry-spell outlook; `get_climate` is registered (`advanced-systems.ts:1794`) but absent from `input-schema-fallbacks.json#tools`.
- **Fix:** add the flux and outlook fields plus a `waterStressAlerts()` source with `enablingTool: 'plant_field'`; add `get_climate` to the fallback JSON.

## Resolved since the prior audit

- Ky overlay is now gated by real crop/stage mapping rather than a bare `Math.min` (`agronomy.ts:151-167`, `yield.ts:240-309`); `etDeficitFactor` and `waterStressKyStage` are observed.
- Tile drainage now reaches soil water through `updateSoilWithFlux` (`agronomy-field-weather.ts:257-272`), with a one-time nightly notice.
- `waterStressFactor` is explicitly documented as advisory (`lat.md/crops.md#Yield and harvest`), removing ambiguity about the live path.

## Recommended fix order

1. **W-01** — make drought fire on the audit seed; **W-02** replace the proxy counterfactual and fix the seed profit floor.
2. **W-03, W-05** — crop-aware ET demand and texture-driven infiltration.
3. **W-04, W-06, W-07** — enforce isolation, expose numeric Ky/flux/outlook.
