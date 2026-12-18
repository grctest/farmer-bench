# Findings and fixes - soil texture water physics (re-audit)

Severity-ranked. Evidence labels: **source-verified** (read in current `src/`),
**committed-artifact** (docs/data), **runtime-probed** (none here),
**historical**. This is a static re-audit after remediation: no runtime probe
was run - no test suite, no check chain, no 365-day season, no model provider.

Severity scale used here: Critical = blocks the season loop; High = a core lens
mechanic is inert or a settlement error is large; Medium = misleading
observation or bounded settlement error; Low = provenance, documentation, dead
code or minor readout.

## Resolved since previous audit

- **F1 (earlier audit, flat infiltration cap; prompt note).** Resolved in the
  narrow sense: `updateSoilWithFlux` now receives `hours: 6` from
  `src/farmbench/engine/agronomy-field-weather.ts` line 323, so the cap is
  `infiltrationCapacityMm(texture, OM) * hours`
  (`src/farmbench/engine/soil.ts` lines 531-539) instead of the flat 50 mm
  fallback. It is not resolved in effect - see H1 below.
- No finding in the previous report is fully resolved. M2 and L2 are partially
  resolved; M1, M3 and L1 are still present (table below).

## Re-audit of the previous report's findings

| Prior | Status | Current evidence |
|---|---|---|
| M1 - texture-derived fields carry no evidence flag | **Still present** | `src/farmbench/engine/observe.ts` lines 4403-4411 stamp `evidenceStatusFor('soil-silt-loam-field-capacity-mm')` on every field; no `provisionalConstantId`; `observe-views.ts` line 3463 is a literal overwritten by observe.ts. Rolled into M10. |
| M2 - opening texture always loam | **Partially resolved** | Acquired parcels now use `soilTextureForClass` (`leases.ts` 511/661/993, `land-auctions.ts` 53-63); opening is still `createSoil('loam')` (`scenario.ts` line 99) and `lease_pasture` writes `soilClass: 'loam'` + loam soil (`leases.ts` 1540-1543). See L3 and M9. |
| M3 - two stress notions, one ambiguous name | **Still present** | `soil.ts#waterStress` keeps its name and is live as the `legacyWaterQuality` floor (`agronomy.ts` line 1949); `etDeficitFactor` is the composite; `waterStressKy` is a Ky coefficient. See M4. |
| L1 - infiltration ignores crust/residue | **Still present** | `infiltrationCapacityMm` depends only on texture and OM (`soil.ts` 295-300). See L5. |
| L2 - no ex-ante infiltration/runoff readout | **Partially resolved** | `infiltrationCapacityMmPerHour` and `hydraulicConductivityMmPerHour` are now published (`observe-views.ts` 3644-3657); expected runoff/ponding are not. See L4. |

Counts: 0 resolved, 2 partially resolved, 3 still present (plus earlier F1
resolved in the narrow sense).

## High

### H1. Texture-limited infiltration never binds in production

- Evidence (**source-verified**): the only production caller
  (`src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`)
  passes `precipMm: localWeather.precipMm / 4` (line 304) - a quarter-day
  amount - together with `hours: 6` (line 323). `updateSoilWithFlux` caps
  infiltration at `infiltrationCapacityMm(texture, OM) * hours`
  (`src/farmbench/engine/soil.ts` lines 531-539), i.e. `Ks * 48` mm/day.
  Daily rain is capped at `MAX_DAILY_PRECIP_MM = 150`
  (`src/farmbench/engine/weather.ts` line 268; up to ~217 mm in a wet
  regime), so the per-phase rain is at most ~54 mm. Loam at OM 4.2 (Ks ~26
  mm/h) has a ~313 mm per-phase cap; clay at OM 4.2 (Ks ~3.1 mm/h) has
  ~37.5 mm and binds only in extreme storms. Five of six textures can never
  produce infiltration excess, so `waterFlux.runoffMm == 0`, ponding is 0,
  and the "rain enters at texture-limited capacity and the excess runs off"
  stage is inert.
- Impact: texture does not differentiate flood/runoff behavior at all; the
  residue of the mechanic is the clay-vs-everything difference only at the
  weather cap.
- Fix: calibrate the rate table to real saturated conductivity (SSURGO:
  clay ~0.1-1 mm/h, loam ~5-15 mm/h) in
  `src/farmbench/engine/soil.ts#hydraulicConductivityMmPerHour`, or derive a
  storm-intensity profile instead of `daily/24`, and add a band test asserting
  `waterFlux.runoffMm > 0` for a 50 mm day on clay and 0 for sand on the same
  day. Keep `hours` as the real event duration.

## Medium

### M4. `etDeficitFactor` is a composite, and `waterStressKy` is not a stress

- Evidence (**source-verified**): `src/farmbench/engine/agronomy.ts`
  `#etWaterQualityFactor` lines 181-197 returns
  `min(1 - waterStress(soil), Ky ET factor)`; the caller multiplies by flood
  and amendment factors and stores it as `etDeficitFactor`
  (lines 2011-2016, 1987). The opening loam is at 70% of field capacity, i.e.
  only 50% available water ((140-80)/(200-80)), so the legacy floor starts at
  0.50 with no ET deficit. `#waterStressKyDiagnostics`
  (lines 205-216) returns `kyForCropStage` (0.4-1.5) and `ky: 0` with
  `kyStageFallback: true` for crops with no Ky entry. The alert
  (`observe-alerts.ts` lines 1611-1634) labels the live composite
  `advisoryOnly: true` and claims `settlementPath: WATER_STRESS_KY`.
- Impact: an agent cannot tell whether a low factor means dry soil, hot air,
  flooding or an amendment; an unsupported crop reads as zero sensitivity.
- Fix: keep `etDeficitFactor` as the Ky ET factor only and publish the legacy
  fraction separately (`availableWaterFraction`); rename
  `soil.ts#waterStress` to `availableWaterDepletion` and
  `waterStressKyDiagnostics` to `kyForStandStage` returning `null` (not 0)
  when no Ky entry exists; in the alert, apply `advisoryOnly` only to
  `advisoryLossFactorLabel('waterStressFactor')`, not to the live factor.

### M5. ET actual and potential use different bases, creating a phantom deficit

- Evidence (**source-verified**): actual ET is the soil loss capped at
  reference `et0` (`soil.ts` line 564: `min(waterAfterDrain - wiltingPoint,
  update.et0Mm)`), while potential is `et0 x drought x cropKc / 4`
  (`agronomy.ts` lines 1950-1953). `CROP_COEFFICIENT_STAGE_BANDS.flowering`
  is 1.15 (`weather.ts` line 1731), so a fully watered corn crop at flowering
  gets ETa/ETm = 0.87 and a Ky-1.5 penalty of ~19.5% on growth sufficiency and
  quality that day.
- Impact: crops are penalized at their most sensitive stage for having a Kc
  above 1, independent of water.
- Fix: score the Ky ratio on one basis - e.g.
  `etActualMm = min(waterAvailableMm, etPotentialMm)` for the ratio, or scale
  the soil ET by `cropCoefficient(cropId, stage)` in `updateSoilWithFlux` -
  and keep the raw soil-water flux separate from the crop-demand ratio.

### M6. `irrigated` is a whole-season flag that cuts ET potential by 15%

- Evidence (**source-verified**): `agronomy.ts` lines 1941-1945 set
  `irrigated` true if `state.water.irrigationEvents` has any event for the
  field in the year; `#etWaterQualityCounterfactual` then computes the
  irrigated factor with `etPotentialMm * 0.85` (lines 252-257), which raises
  ETa/ETm by ~17.6% for every later day of the season.
- Impact: one early irrigation pass removes stress through flowering and
  grain fill even when no water is applied; the "counterfactual" is not a
  comparison but a live discount.
- Fix: scope `irrigated` to today (an event on `completedClock.yearIndex/day`,
  or an active irrigation order), compute the irrigated factor with the same
  ETm as rainfed, and publish the rainfed-vs-irrigated comparison as a
  separate readout instead of feeding the 0.85 potential into quality.

### M7. Irrigation delivery can add more water than is pumped and charged

- Evidence (**source-verified**): `water-rights.ts#applyIrrigateCompletion`
  lines 1888-1904 compute
  `deliveryFactor = stageWeight * uniformityFactor * setback.efficacy`, with
  `IRRIGATION_STAGE_WEIGHTS` up to 1.5 (lines 911-924) and VRI factors up to
  1.5 (`variable-irrigation.ts` lines 144-159). Soil gains
  `appliedMm * deliveryFactor`, while the right and energy are charged on
  `appliedMm` (lines 1911-1932).
- Impact: up to 2.25x free water at peak stage; the water balance between
  permit, pump and soil does not close.
- Fix: clamp the soil-water delivery to
  `min(1, stageWeight) * uniformityFactor * setback.efficacy`, or account the
  right and energy on `effectiveMm`; keep stage weighting as a yield-response
  multiplier, not a water multiplier.

### M8. Actual infiltration-excess runoff is discarded downstream

- Evidence (**source-verified**): `agronomy-field-weather.ts` lines 351-354
  compute `runoffDepthMm = max(precipMm/4, waterFlux.runoffMm)`, which always
  equals `precipMm/4` because flux runoff cannot exceed precipitation. That
  value drives P/K runoff (`runoffForField`, lines 355-365), waterway sediment
  (`agronomy.ts` lines 1516-1523) and drained-field pond depth (lines
  374-387).
- Impact: nutrient loss and pond/drown risk are driven by gross rain, never by
  infiltration excess or texture; H1's fix would still have no downstream
  effect.
- Fix: use `soilWeatherFlux.waterFlux.runoffMm` (+ persisted ponding) as the
  runoff depth for those processes and keep gross precipitation only as a
  fallback; add a test where a high-infiltration texture yields zero P/K
  runoff.

### M9. `lease_pasture` materializes an invalid soil class and loam texture

- Evidence (**source-verified**): `src/farmbench/tools/registry/leases.ts`
  lines 1534-1546 create a pasture field with `soilClass: 'loam'` (a texture
  name where classes are A+/A/B+/B/C) and `soil: createSoil('loam')`, while
  every other acquisition path uses the parcel class proxy.
- Impact: `soilClassYieldMultiplier('loam')` returns 1 (neutral/A+ ceiling),
  `slopePctForField` reads 1%, and the pasture's water physics are loam
  regardless of the parcel.
- Fix: resolve the parcel (`state.land.parcels.find(p => p.parcelId ===
  parcelId)`) and write its class with
  `createSoil(soilTextureForClass(parcel.soil_class))`; when no parcel exists,
  use a valid default class and stamp `textureSource: 'pasture-default'`.

### M10. Texture provenance is hardcoded, incomplete and contradicts the code

- Evidence (**source-verified**): `observe.ts` lines 4403-4411 label every
  field with the status of `soil-silt-loam-field-capacity-mm` whatever its
  texture; `observe-views.ts` line 3463 writes a literal `'provisional'` that
  observe.ts overwrites; `PROVISIONAL_REGISTER`
  (`src/farmbench/catalog/provisional.ts` lines 82-108) has only silt-loam
  FC/WP/K rows and no loam/sand/clay rows; the denitrification row says
  "0.60 WFPS in code" (lines 127-135) while `DENITRIFICATION_ONSET_WFPS` is
  0.5 (`soil.ts` lines 455, 602-609).
- Impact: an agent cannot tell calibrated physics from a provisional estimate
  per field, and one published register value disagrees with the engine.
- Fix: derive per field from `field.soil.texture` the matching register ids
  and publish `{ evidenceStatus, provisionalConstantId }`; add the missing
  texture rows (or one row per texture); correct the register to the live 0.50
  (or raise the code to 0.60 if intended); delete the duplicate literal at
  `observe-views.ts` line 3463.

## Low

### L3. Opening texture is hardcoded and the class proxy is duplicated

- Evidence (**source-verified**): `src/farmbench/engine/scenario.ts` line 99
  `createSoil('loam')`; `soilTextureForClass` exists twice, verbatim, in
  `leases.ts` lines 146-150 and `land-auctions.ts` lines 38-42.
- Fix: move one `soilTextureForClass` to a shared engine/catalog module and
  call it from `startingSoil` with the opening parcel's class; keep the OM/N/pH
  overrides.

### L4. Ex-ante runoff/ponding readout still missing

- Evidence (**source-verified**): the field read publishes
  `infiltrationCapacityMmPerHour` and `hydraulicConductivityMmPerHour`
  (`observe-views.ts` 3644-3657) but no expected runoff or ponding for
  forecast rain; `runoffPKgHa` is nutrient mass, not water depth.
- Fix: publish expected quarter-day runoff and ponded mm for the forecast rain,
  labelled estimate, from the same `updateSoilWithFlux` inputs.

### L5. Infiltration ignores crust and residue

- Evidence (**source-verified**): `infiltrationCapacityMm` depends only on
  texture and OM (`soil.ts` 295-300), while crusting exists in
  `timing-curves.ts#crustingEmergenceLossFraction` and residue in
  `coverFractionForField`.
- Fix: multiply infiltration by a persisted crust/residue factor where
  available, or document the omission in `lat.md/crops.md#Soil`.

### L6. Organic matter never changes field capacity

- Evidence (**source-verified**): `organicMatterWaterRetentionBonusMm`
  (`soil.ts` 316-326) has no caller outside its own alias; `createSoil` and
  `withOrganicMatter` never apply it.
- Fix: apply it when OM changes (recompute FC/WP) or delete it and its alias;
  today OM only affects conductivity/infiltration.

### L7. Dead alias exports in `soil.ts`

- Evidence (**source-verified**): lines 478-492 alias
  `fieldCapacityForTexture`, `wiltingPointForTexture`,
  `hydraulicConductivity`, `infiltrationCapacity`, `drainageRate`,
  `organicMatterWaterRetentionBonus` and `trafficabilityReason`; no consumer
  uses the aliases (callers import the real names).
- Fix: delete the aliases or route callers through them.

### L8. `get_field_status` omits the texture water limits

- Evidence (**source-verified**): `observability.ts` lines 589-600 publish
  `texture`, `soilWaterMm` and chemistry but not `fieldCapacityMm`,
  `wiltingPointMm`, available water or its fraction, which the turn
  observation does publish (`observe-views.ts` 3641-3643).
- Fix: add `fieldCapacityMm`, `wiltingPointMm`, `availableWaterMm` and
  `plantAvailableWaterFraction` to the field-status soil block.

### L9. Design-doc drift against the live water gates

- Evidence (**committed-artifact** vs **source-verified**):
  `lat.md/weather.md` line 80 says a "~95% field-capacity wet threshold" while
  the code uses 0.85 available water and 0.75 WFPS (`soil.ts` 404-476);
  `lat.md/crops.md` line 76 and `yield.ts` lines 89-95 describe the Ky ET path
  as live water stress while the available-fraction floor is also live inside
  `etDeficitFactor` (M4).
- Fix: update the doc passages to the live gates and authorities (or restore
  0.95 in code if that was intended), and name both live stress inputs.

### L10. Ponding unit inconsistencies

- Evidence (**source-verified**): `pondDepthMmForField` receives
  `infiltrationCapacityMm` (mm/hour) as `infiltrationMmPerDay`
  (`agronomy-field-weather.ts` lines 374-387), but the value cancels
  algebraically in the final depth (`tile-drainage.ts` lines 276-287,
  334-356), so the parameter is inert; in `updateSoilWithFlux` line 588 the
  mm/hour drainage rate is multiplied by `hoursScale` and then divided by 24
  again; `pondingMmFromRunoff` (`soil.ts` 386-397) reduces to
  `max(0, runoffMm - drainageMm)` with a redundant `min`.
- Fix: drop the inert infiltration argument (or use it correctly), use one
  unit convention for `drainageRateMmPerHour` in the ponding term, and simplify
  `pondingMmFromRunoff`.
