# Findings and fixes — soil-texture water physics farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: texture-driven water physics only.

## Current findings

### F1 — Medium [S] Texture-derived observation fields lack an evidence/status flag
`observe-views.ts:1753-1768` publishes `soilTexture`, `fieldCapacityMm`, `wiltingPointMm`, `hydraulicConductivityMmPerHour` and `infiltrationCapacityMmPerHour` with no `evidenceStatus`, though the docs call the capacities provisional and `get_corn_mrtn_n_rate_band` attaches `evidenceStatus:'provisional'`. An agent can mistake provisional physics for settled fact. **Fix:** attach `evidenceStatus:'provisional'` to texture-derived observation fields and `get_field_status`. **Positive regression:** a clay field's capacity fields carry `evidenceStatus:'provisional'`. **Negative regression:** a non-texture field such as `soilTexture` string alone remains unflagged.

### F2 — Medium [S][A] Profit lens is a generic soil proxy; no profitable seed
`lensCounterfactuals['soil-texture-water-physics-farmer']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:727-732`) is `soilLens(..., FERTILE, DEPLETED, ['loam','compacted-clay'])`, sharing hashes/delta with other soil lenses; the published seeds in `docs/reference/scripted-year-baseline.json` are unprofitable. With texture-limited infiltration now live, the lens still does not isolate physics from class/fertility. **Fix:** sand-versus-clay driver at constant class plus a profitable seed. **Positive regression:** sand arm differs from clay arm in water balance/NAV at fixed class. **Negative regression:** equal-texture arms differing only in starting soil reproduce the old shared delta (proxy remains).

## Resolved since the prior audit

- **Former F1 — production soil update bypassed texture-limited infiltration:** RESOLVED. `agronomy-field-weather.ts:295-299` passes `hours: 6` into `updateSoilWithFlux`, so `infiltrationCapacityMm(texture, OM) × hours` now reaches live soil water (the flat 50 mm cap no longer applies). [S]
- **Former F3 — texture's settlement effect was only the class ceiling:** RESOLVED. With `hours` supplied, hydraulic conductivity/infiltration set live soil water and ET deficit; the class ceiling is no longer the sole channel. [S]
- **Former M-2 — `waterStress` advisory/live mismatch:** RESOLVED. `lat.md/crops.md#Yield and harvest` labels `waterStressFactor` advisory; live stress is `etDeficitYieldFactor` (`yield.ts`). [S]
- **Former proof gap:** a lens counterfactual is published; its weakness is retained as F2. [A]

## Verified working (not findings)

`createSoil` seeds real texture-derived capacity/wilting point (`soil.ts:189-215,263-270`); `infiltrationCapacityMm`/`hydraulicConductivityMmPerHour` (`:273-297`) feed live soil water; `etDeficitYieldFactor` with `WATER_STRESS_KY` (`yield.ts`) is the settlement channel; `isTrafficable` gates work (`soil.ts:631`); texture influences ponding (`agronomy-field-weather.ts:318-331`). No runtime probe or artifact regeneration.
