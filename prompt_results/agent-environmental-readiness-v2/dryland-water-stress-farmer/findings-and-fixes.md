# Findings and fixes — dryland water-stress farmer (current re-run)

Re-audit against current `src/`, `lat.md/` and the committed reference artifact. Evidence: **[S] source-verified**, **[R] runtime-probed** (Node 26 type-stripping), **[A] committed-artifact**. No live provider; no source/`lat.md/`/golden/reference changes.

## Verdict

Seven stale findings re-verified. Stage-weighted Ky is real and partly observed; reachability improved this pass (a public arming tool can now stage drought), but the default seed is still dormant and the profit proof remains a fertility proxy. No finding is fully resolved; W-01 is downgraded from Critical to Critical/partial.

## Summary table

| ID | Severity | Finding | Status | Evidence |
|---|---|---|---|---|
| W-01 | Critical→partial | Drought dormant on audit seed; new arming path exists | PARTIAL | [R][S] |
| W-02 | High | Proxy counterfactual and no profit floor | OPEN | [A][S] |
| W-03 | High | ET demand crop-agnostic (no Kc) | OPEN | [S] |
| W-04 | Medium-High | `irrigated` flag inert | OPEN | [S] |
| W-05 | Medium | Flat 50 mm infiltration cap in live flux | OPEN | [S] |
| W-06 | Medium | Silent Ky fallback | OPEN | [R][S] |
| W-07 | Medium | ET flux/outlook absent from observation | OPEN | [S] |

### W-01 — Drought dormant on default seed (partial)
[R] 0 drought rolls on seed 1 across 365×4 draws (catalog p=0.12); crop ET gates on `isEventActive` (`agronomy.ts:769`), not `droughtActiveForState` (`events.ts:304-309`). NEW [S]: `arm_disaster_campaign` with `eventId:'drought'` (`tools/registry/events.ts:203-290`) publicly stages the event, and `isEventActive` then fires — reachability is fixed, default-seed occurrence is not.
**Fix:** assert the audit seed sees drought (scenario pack or default arming); route crop ET through `droughtActiveForState`.

### W-02 — Proxy counterfactual
`soilLens('dryland-water-stress-farmer','soil.N/P/K + organic matter',FERTILE,DEPLETED,...)` (`lifecycle-drivers-environmental.ts:751-757`); artifact seed 3 delta 142479, `pass:true`; seeds 1/2/3 `profitable:false`. [A][S]
**Fix:** real ET/Ky paired driver with a profitable seed.

### W-03 — Crop-agnostic ET demand
`et0Mm = max(0.5,(tMean+10)/5+0.5·u1)` (`weather.ts:357`); `etPotentialMm = et0 × (drought?1.5:1)/4` (`agronomy.ts:1419`) with no `Kc(stage)`. [S]
**Fix:** `et0 × cropCoefficient(cropId, stage)` with published bands.

### W-04 — Irrigation flag inert
`irrigated?: boolean` declared (`agronomy.ts:148`), passed (`:1420-1422`), never read in `etWaterQualityFactor` (`:142-167`). [S]
**Fix:** consume or delete; add rainfed-vs-irrigated counterfactual.

### W-05 — Flat infiltration cap
`soil.ts:501-508`: texture capacity used only when `hours` supplied, else flat 50; `agronomy-field-weather.ts:266-272` omits `hours`. [S]
**Fix:** pass `hours: 0.25`.

### W-06 — Silent Ky fallback
`waterStressStageFor` returns undefined for unmapped stages (`yield.ts:240-276`); `kyForCropStage` returns `overall` silently (`:278-290`). [R] corn `planted` → undefined; fallback Ky 1.3; ETa/ETm 0.5 gives 0.25 (VT_R1) vs 0.35 (fallback). [S]
**Fix:** publish numeric Ky + `kyStageFallback` flag.

### W-07 — Observation gaps
`FieldObservation` (`observe.ts:713-824`) has `etDeficitFactor`/`waterStressKyStage` but no ETa/ETm/demand or multi-day outlook; `get_climate` registered (`advanced-systems.ts:1950`) but absent from fallback JSON. [S]
**Fix:** add flux/outlook fields, `waterStressAlerts()`, `get_climate` to fallback.

## Previously reported — now resolved / partial

`droughtActiveForState` detects event OR regime and is observed (`events.ts:304-309`, `observe-views.ts:1991`) [S]; Ky overlay gated by crop/stage mapping [S]; tile drainage reaches soil water via flux [S]; waterStressFactor documented advisory in `lat.md/crops.md#Yield and harvest` [S]; NEW public arming tool for drought [S].

## Confirmed working (not findings)

`updateSoilWithFlux` mass-conserving water step [S]; `WATER_STRESS_KY` calibrated table [S]; `etDeficitYieldFactor` canonical Ky relation [S][R]; daily quality telemetry published [S].

## Recommended fix order

W-02 + W-01 → W-03 + W-05 → W-04 + W-06 + W-07.
