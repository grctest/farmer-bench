# Findings and fixes — weather-damage-to-panels farmer (re-run)

Severity order: Critical / High / Medium / Low. All findings re-verified against current source this pass.

## F-01 — High — Profit lens is a 1-day power proxy, not a storm/structure season

**Evidence (source-verified):** `lifecycle-drivers-environmental.ts#powerLens` (`:522-559`) backs id `weather-damage-to-panels-farmer` (`:926-932`); it sets `power.availabilityFactor` and a synthetic electricity lot. `scenario-library.ts#runLensCounterfactual` defaults `days = 1` (`:791`); `runAllLensCounterfactuals` (`:830-838`) omits the argument.
**Fix:** add a 365-day storm driver that damages and repairs structures and compares NAV plus settled energy cash.

## F-02 — Medium-High — Hail swath reaches crops but not panels/structures

**Evidence (source-verified):** `weather.ts#hailSwathIntensity` (`:1273`) and `#hailDamageForField` (`:1318`) are consumed by the agronomy crop path. `events.ts:609-623` calls `applyStructureWeatherDamage` with only `eventId`/`severity`, no `fieldId`/`structureIds`; the default targets all structures (`infrastructure-assets.ts:779-806`), so panels receive event-wide severity, not field-local swath intensity.
**Fix:** compute site-level swath intensity from the site's `fieldId` and pass filtered `structureIds` using the canonical condition write.

## F-03 — Medium — Fire structure damage bypasses the canonical valuation write

**Evidence (source-verified):** `events.ts:472-484` accumulates 25 damage points per fire and `events.ts:523-531` subtracts them with a raw spread (`condition: Math.max(0, structure.condition - damage)`). `machinery.ts#applyStructureConditionWrite` (`:433-445`, stamps `fullResaleValueCents`) is used by the storm path (`infrastructure-assets.ts:1207`) and flood path but not fire, so `scoring.ts#structureWriteDownCents` (`:285-298`) falls back.
**Fix:** call `applyStructureConditionWrite` in the fire branch and add an invariant that `condition < 100` implies a stamped resale basis.

## F-04 — Medium — No calibrated structure-damage severity band

**Evidence (source-verified):** `calibrated-weather.ts#CALIBRATED_EXTREMES` (`:283-357`) has crop/outage bands only; structure loss uses private `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` (`infrastructure-assets.ts:101`) and a separate fire literal 25 (`events.ts:482`).
**Fix:** publish per-extreme `structureConditionLossPct` bands and consume them in both damage paths.

## F-05 — Low — No effective-capacity readout for damaged energy sites

**Evidence (source-verified):** `diversified-enterprises.ts#energyCapacityFactor` (`:120`) is applied at settlement (`:796`), but status publishes only `capacityKw`/`conditionFactor` (`diversification.ts:540-563`).
**Fix:** publish `effectiveCapacityKw` and estimated post-damage kWh.

## Confirmed working (not findings)

- Extremes default-enabled and event-rolled (`calibrated-weather.ts:371-380`; `events.ts:301-340`) — source-verified.
- Storm/flood paths write condition + resale canonically and emit NAV write-downs (`infrastructure-assets.ts:751-866,1142-1214`; `scoring.ts:285-347`) — source-verified.
- Settlement derates energy revenue by structure condition (`diversified-enterprises.ts:796-801`) — source-verified.
- Observation publishes structure condition, storm damage %, cause and enabling tools (`observe.ts:1955-1963`) — source-verified.

## Previously-reported items that no longer reproduce

None; all five prior findings still reproduce in current source.

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05.
