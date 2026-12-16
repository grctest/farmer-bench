# Stage 1 - Orientation

## What works (source-verified)

- Each field carries a persisted `microclimate` profile (`FieldWeatherProfile`:
  `relativeElevationM`, `frostPocketOffsetC`, `drydownRatePctPerDay`,
  `hailRiskMultiplier`, optional `locationM`), resolved with neutral defaults by
  `src/farmbench/engine/weather.ts#fieldWeatherProfileForField`.
- The observation publishes the profile fields (`src/farmbench/engine/observe-views.ts`
  lines 3760-3762) beside the regional forecast band.
- `MICROCLIMATE_CATALOG` seeds per-field identities at opening
  (`microclimateForIdentity(parcelId, fieldId)`), and `get_climate` gives the
  regime.
- `setFieldMicroclimate` / the microclimate read are registered tools
  (`src/farmbench/tools/registry/quotes.ts`).

## Gaps for an agent

- The profile is published, but the *effect* (degrees of frost offset actually
  applied, hail multiplier on today's swath, drydown points per day) is not
  shown as a per-field differential readout (Low).
- `fieldLocationFromId` vs `locationForMicroclimateIdentity` use different hash
  bases (`microclimateCentroidGapM` reports the gap), so the field's position
  is ambiguous between frost and swath geometry (Low).

## Verdict

**Exposed and functional** for profile state.
