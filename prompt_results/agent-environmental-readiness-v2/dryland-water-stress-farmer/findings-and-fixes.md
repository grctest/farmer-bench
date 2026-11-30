# Findings and fixes — dryland water-stress farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: rainfed stage-weighted drought only.

## Current findings

### F1 — High [S][A] Defining drought is dormant on the default seed
`arm_disaster_campaign` with `eventId:'drought'` (`tools/registry/events.ts`) can stage a drought publicly and the crop ET branch responds once armed, but the fixed audit seed produces no drought roll across the season, so no unassisted fixed-seed run exercises the deficit. The persona's whole edge is dormant by default. **Fix:** ship a scenario pack (or published default arming) that guarantees a drought on the audit seed and assert the ET deficit widens. **Positive regression:** the seeded year shows `droughtActiveForState === true` and a non-zero `etDeficitFactor` at a sensitive stage. **Negative regression:** a control run without the drought shows zero ET-driven deficit.

### F2 — High [S][A] Profit lens is a fertility proxy, not water stress
`lensCounterfactuals['dryland-water-stress-farmer']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:752-758`) is `soilLens('soil.N/P/K + organic matter', FERTILE, DEPLETED, ['rainfed','dryland-stressed'])`, with the same delta as the nutrient and wind-drift lenses; the published seeds in `docs/reference/scripted-year-baseline.json` are unprofitable. **Fix:** paired ET/Ky drought-vs-control driver using `arm_disaster_campaign`, with a published NAV band and a profitable seed. **Positive regression:** drought-armed arm NAV < control arm NAV at fixed soil. **Negative regression:** equal-drought arms differing only in soil reproduce the old shared delta (proxy remains).

## Resolved since the prior audit

- **Former W-03 — crop-agnostic ET demand:** RESOLVED. `agronomy.ts:1540-1553` calls `cropCoefficient(cropId, stage)` and uses `et0 × cropKc` in `etPotentialMm`. [S]
- **Former W-04 — `irrigated` flag inert:** RESOLVED. `etWaterQualityFactor` (`agronomy.ts:155-165`) picks `irrigatedFactor` vs `rainfedFactor` from `etWaterQualityCounterfactual` (`:186-220`); the caller derives the flag from irrigation events (`:1541-1553`). [S]
- **Former W-05 — flat infiltration cap:** RESOLVED. `agronomy-field-weather.ts:295-299` passes `hours: 6` into `updateSoilWithFlux`. [S]
- **Former W-06 — silent Ky fallback:** RESOLVED. `waterStressKyDiagnostics` (`agronomy.ts:169-180`) publishes numeric `ky` and `kyStageFallback`; both are exposed in `observe-views.ts:1956` and `observability.ts:874`. [S]
- **Former W-07 — ET flux/outlook absent from observation:** RESOLVED. `FieldObservation` (`observe.ts:874-880`, `observe-views.ts:1946-1968`) publishes `waterStressKyStage`, `kyStageFallback`, `etPotentialMm`, `etActualMm` and `etDeficitMm`. [S]
- **Former partial W-01 (reachability):** `arm_disaster_campaign` publicly stages drought; default-seed occurrence remains F1. [S]

## Verified working (not findings)

`updateSoilWithFlux` (`soil.ts`) is a mass-conserving daily water step; `WATER_STRESS_KY` and `etDeficitYieldFactor` (`yield.ts`) apply the canonical Ky relation; `droughtActiveForState` detects event OR regime (`events.ts:304-309`); `waterStressFactor` is documented advisory; the quality product reaches `biologicalYield` (`yield.ts:28-33`). No runtime probe or artifact regeneration.
