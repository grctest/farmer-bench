# Stage 5 - Rainfed-only isolation

With irrigation explicitly excluded, does the drought effect stand on its own instead of
being masked or rescued by a water tool?

**Status: the yield effect stands alone; the readouts still assume irrigation.**

## Source trace

- The drought effect is computed from soil water and ET in
  `src/farmbench/engine/agronomy.ts#createAgronomySystem` regardless of whether the farm
  owns water rights. Nothing in the yield path requires an irrigation tool.
- `irrigated` is derived from `state.water?.irrigationEvents` for the field and year.
  `agronomy.ts#etWaterQualityFactor` then chooses
  `etWaterQualityCounterfactual(...).irrigatedFactor`, which uses
  `etPotentialMm * 0.85`.
- Irrigation events are written only by `src/farmbench/engine/water-operations.ts`
  and `water-rights.ts`.
- A drought year suppresses rain and raises ET 1.5x
  (`agronomy-field-weather.ts#settleFieldWeatherAndSoil`), so the effect is not masked
  by a default water supply.

## What works

- A rainfed farm that never irrigates gets the pure rainfed factor; no hidden water
  rescue exists in the yield path.
- The deficit is charged through the stand's daily quality, independent of fertility or
  pest channels.

## Gaps

- D-3: the `irrigated` counterfactual is a fixed 15% demand haircut keyed to a boolean,
  not to the depth actually applied. It can overcredit an irrigated field and it is not
  a real water balance. For this rainfed persona it is inert, but the published
  counterfactual can mislead.
- D-4: the water-stress alert says "check irrigation" even though this persona
  deliberately has no rescue; the enabling tool is `get_soil_report`, not a water tool.

## Verdict

Isolation holds: no water tool is required and none silently rescues the stand. Clean up
the irrigation-flavoured readouts (D-3, D-4).
