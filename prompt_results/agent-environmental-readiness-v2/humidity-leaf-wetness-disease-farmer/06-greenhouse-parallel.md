# Stage 6 - Greenhouse parallel

## What works (source-verified)

- `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor({humidityPct, beneficialReleases})`
  is 1 below the mold humidity threshold and rises above it, reduced by
  beneficial releases.
- `#greenhouseDiseaseFactorForDay(seed, day, climate)` blends inside-cover
  humidity with the day's live outside RH by mode exchange (vent 0.35, else
  0.12), so a vented house tracks outdoor humidity and a closed house tracks its
  setpoints - real climate coupling.
- Settlement-time disease pressure for protected fields carries the nightly
  weather blend and warm degree-hours into crop quality (module docstring,
  `settlement-time disease pressure`).
- Greenhouse mode management (`set mode vent/heat/closed`) is exposed by the
  greenhouse tools (`lat.md/crops.md#Greenhouse climate and IPM`), and IPM
  beneficial releases are a paid action.

## Gaps for an agent

- Humidity setpoints and the mold threshold are engine-internal; the agent can
  set a mode but not see the effective humidity the factor uses (Low).
- The outside-RH exchange uses `dailyWeather` without the regime, so a drought
  year's greenhouse exchange reads neutral-regime humidity (Low).

## Verdict

**Functional**: covered-crop humidity drives a real disease factor.
