# Findings and fixes — weather-damage-to-panels farmer

Severity order: Critical / High / Medium / Low. All claims source-verified; no runtime probe was run for this lens.

## F-01 — High — Profit lens is a 1-day power proxy, not a storm/structure season

**Evidence:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#powerLens` (`:522-559`) backs id `weather-damage-to-panels-farmer` (`:926-932`); it sets `extendedSystems.power.availabilityFactor` and a synthetic electricity lot. `src/farmbench/runner/scenario-library.ts#runLensCounterfactual` (`:788`) uses `days = 1`; `runAllLensCounterfactuals` (`:830-838`) does not override it.
**Fix:** add a 365-day storm driver that damages and repairs structures and compares NAV plus settled energy cash.

## F-02 — Medium-High — Hail swath reaches crops but not panels/structures

**Evidence:** `weather.ts#hailSwathIntensity` (`:1273`) and `#hailDamageForField` (`:1318`) are consumed only by `agronomy.ts:1202-1235`. `events.ts:609-623` passes no `fieldId`/`structureIds` to `applyStructureWeatherDamage`, whose default targets all structures (`infrastructure-assets.ts:779-806`).
**Fix:** compute site-level swath intensity from the site's `fieldId` and pass filtered `structureIds` (with the canonical condition write).

## F-03 — Medium — Fire structure damage bypasses the canonical valuation write

**Evidence:** `events.ts:460-472,511-519` subtracts 25 condition points with a raw spread; `machinery.ts#applyStructureConditionWrite` (`:433-445`, stamps `fullResaleValueCents`) is used by the storm path (`infrastructure-assets.ts:793`) and flood path (`:1207`) but not by fire. `scoring.ts#structureWriteDownCents` (`:285-298`) then uses its fallback branch.
**Fix:** call `applyStructureConditionWrite` in the fire branch; add an invariant for `condition < 100`.

## F-04 — Medium — No calibrated structure-damage severity band

**Evidence:** `calibrated-weather.ts#CALIBRATED_EXTREMES` (`:283-357`) has crop/outage bands only; structure loss uses private `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` (`infrastructure-assets.ts:101,773-778`) and a separate fire literal 25 (`events.ts:470`).
**Fix:** publish per-extreme `structureConditionLossPct` bands and consume them in both paths.

## F-05 — Low — No effective-capacity readout for damaged energy sites

**Evidence:** `diversified-enterprises.ts#energyCapacityFactor` (`:120`) is applied at settlement (`:796`), but `get_enterprise_status` publishes only `capacityKw`/`conditionFactor` (`tools/registry/diversification.ts:540-563`).
**Fix:** publish `effectiveCapacityKw` and estimated post-damage kWh.

## What is confirmed working (not findings)

- Extremes default-enabled and event-rolled (`calibrated-weather.ts:371-380`; `events.ts:301-340`).
- Storm/flood paths write condition + resale canonically and emit priced NAV write-downs (`infrastructure-assets.ts:751-866,1142-1214`; `scoring.ts:285-347`).
- Settlement derates energy revenue by structure condition (`diversified-enterprises.ts:796-801`).
- Observation publishes structure condition, storm damage %, cause, NAV write-down and enabling tools (`observe.ts:1955-1963,1986-1993`).

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05.
