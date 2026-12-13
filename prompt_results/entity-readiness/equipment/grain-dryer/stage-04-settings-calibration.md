# Stage 4 - Settings and calibration

Verdict: **Partially functional** (source-verified). Finding GD-01 (Medium).

## Claim under test

The provisional 0.02 gal/bu/point and 500 bu/h are checked against the calibrated 0.018-0.022 band. A calibration action or documented calibrated value is reachable; `estimateDrying`/`dryerBatchFuelGallons` use the calibrated `fuelLitresPerBu`, not a caller label. The temperature setting governs `heatDamageShare` so damage appears only above 60 C, settings are observable, and an out-of-band setting fails safely.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Calibrated rate | `drying.ts#DRYER_FUEL_GALLONS_PER_BU_PER_POINT` 384 = `dryingFuelGalPerBuPerPoint()` (midpoint 0.02 of the 0.018-0.022 band, calibrated-livestock.ts 536-562) | source-verified |
| Caller rate ignored | `dry_batch` echoes `rateCentsPerBu`; `dryerBatchFuelGallons` defaults to the calibrated constant | source-verified |
| Temperature authority | `effectiveDryingAirTempC` (1914-1927) reads `state.dryer.airTemperatureC` (or 60 default), clamps 0-120; `dry_batch` ignores `dryingTempC` (1217-1223) | source-verified |
| Heat damage | Generic ceiling 60 C (`MAX_DRYING_AIR_TEMP_C` 1888), dry-bean 35 C (`DRY_BEAN_MAX_DRYING_AIR_TEMP_C` 1904); `heatDamageShare` 1937, `cropHeatDamageShare` 1960 | source-verified |
| Observability | `dry_batch` returns `dryingTempC`, `maxDryingAirTempC`, `heatDamageShare`, `fuelRateSource: calibrated_drying_band`, `dryingTempSource: persisted_dryer_state` | source-verified |
| Calibration action | None dedicated; the band is a code constant (no tool changes `fuelLitresPerBu` on a persisted dryer) | source-verified |

## GD-01 (Medium): heat-damage onset is split, and the published helper is dead with a stale 35 C comment

- Generic grain damage starts above 60 C (`heatDamageShare` 1945), but dry bean starts above 35 C (`cropHeatDamageShare` + `maxDryingAirTempCForCrop`) - the persona's "damage only above 60 C" is therefore not uniform.
- `src/farmbench/tools/registry/infrastructure.ts#dryingHeatShare` (118-128) is exported but has no caller, and its comment claims "safe default is the published 35 C ceiling" while the default argument is `MAX_DRYING_AIR_TEMP_C` (60).
- There is no calibration action: `fuelLitresPerBu` is a state field but no tool writes it, so the "provisional vs calibrated" distinction is a code constant, not an agent-visible setting.

Fix: name the dry-bean 35 C ceiling in the tool description and risk readout; delete or fix `dryingHeatShare` (default to the crop's ceiling and wire it); expose the calibrated band and the dryer's fuel rate as read-only status. Positive regression: a 40 C batch damages dry beans but not corn. Negative: a 70 C batch damages both.

## Notes

- The prior High "35 C onset versus the advertised 60 C ceiling" could not be reproduced as stated in current source: generic grain uses 60 C, and dry bean's 35 C is a documented crop-specific ceiling. It is recorded here as Medium for the inconsistency, not as a proven High.
