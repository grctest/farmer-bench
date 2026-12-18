# Stage 2 — Weather factor

**Question.** Does `transplantWeatherFactor` derive establishment from the seeded night cold, not a
caller bonus?

**Intended behavior (docs).** `lat.md/crops.md#Greenhouse climate and IPM` says
`useTransplantBatch` applies year-indexed cold-weather and batch-health factors to establishment and
that whole-field settlement applies reduced health to stand population. `lat.md/weather.md#Daily
weather` defines seeded daily temperature and the regime-aware resolver `weatherForStateRead`.

## What works (source-verified)

- **The factor is seeded, not caller-supplied.** `src/farmbench/engine/transplants.ts#transplantWeatherFactor`
  (lines 349–357) reads `weatherForRunDay({ seed, day, yearIndex }).tMinC` and feeds the private
  `#weatherFactorForNightMin`: `0.9` at or below 0 °C, `0.95` at or below 5 °C, `1` above. The
  planting frost gate likewise ignores a caller-supplied `forecastMinC` in
  `src/farmbench/tools/registry-work-order-planting.ts#plantingFrostAssessment` (lines 177–186).
- **The preview and hand-off share one formula.** `#transplantEstablishmentPreview` computes
  `effectiveFactor = healthFactor × weatherFactor` from the same night minimum, and
  `#useTransplantBatch` (lines 475–480) use it to bank the field markers; `#transplantNightForecast`
  reuses the preview for every night row. There is no parallel number in the UI.
- **Health and cold compose.** `#transplantHealthPopulationFactor` maps `healthPct/100` into `[0,1]`,
  so a low-health batch compounds with a cold night rather than being replaced by it.

## What is broken or missing for an AI agent

- **The exported authority is dead.** A repository-wide search finds `transplantWeatherFactor` only
  at its definition plus tests (`tests/unit/v6-domain-night.test.ts:300`,
  `tests/harvest-context.test.ts:258`). The live logic is the private `weatherFactorForNightMin`,
  called directly by `#transplantEstablishmentPreview` and `#transplantNightForecast`. A caller of
  the documented export can drift from settlement behavior without any test catching it — the exact
  "dead/advisory seam" the prompt asks us to flag.
- **Step-shaped and physically coarse.** Three nights at −4 °C, 0 °C and 2 °C all return `0.9`; 5 °C
  and 20 °C both return `1`. There is no continuous temperature response and no crop hardiness
  input, even though `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C` and
  `src/farmbench/engine/timing-curves.ts#frostKillFactor` exist and the planting gate uses them.
  Confirms the prompt's "[Medium-High] regime-blind" caveat.
- **Regime and field blind.** `weatherForRunDay` derives a regime from `(seed, yearIndex)` when no
  `climate` is passed, but the transplant read passes neither the persisted `state.climate` nor
  `state.events` nor a field microclimate/frost-offset profile. `weatherForStateRead`
  (`weather.ts:2125–2163`) is the single authority the docs say read paths should use; transplants do
  not.
- **Two different night readings at hand-off.** The card uses `weatherForRunDay` (year-indexed), while
  `#plantingFrostAssessment` uses `dailyWeather(context.seed, state.clock.day).tMinC` (neutral
  regime) before applying `frostAdjustedForecastMinC(field, ...)`. In a non-neutral climate year the
  card's frost flags and the actual planting gate can read different minima.
- **Cold cannot kill establishment here.** The factor floor is `0.9`; a severe freeze still only
  discounts establishment by 10% through this path. Stand failure, if any, comes from the separate
  `frostStandFailed`/`failedStandRisk` gate on the planting work order.

## How to fix

- `src/farmbench/engine/transplants.ts`: make the exported `#transplantWeatherFactor` the single
  authority — have `#transplantEstablishmentPreview` and `#transplantNightForecast` call it, delete
  the private `#weatherFactorForNightMin`, or export the private helper and re-implement the public
  one in terms of it.
- Same file: change the factor to a continuous, hardiness-aware function (e.g. accept `cropId`, read
  `FROST_CROP_HARDINESS_C`, return 0 below hardiness and ramp 0.85→1 between hardiness and ~8 °C),
  and resolve weather through `weatherForStateRead` with `climate`, `climateCatalog`, `events` and the
  destination field's frost profile.
- `src/farmbench/tools/registry-work-order-planting.ts#plantingFrostAssessment`: use the same
  `weatherForStateRead` coordinates so the card and the hand-off gate cannot disagree.
