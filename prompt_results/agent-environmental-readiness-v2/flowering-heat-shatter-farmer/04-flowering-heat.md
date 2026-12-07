# Stage 4 — Flowering heat

Does a hot day during flowering actually cut grain set via a stage-specific
factor, and is it fatal at extreme heat?

## What is supposed to happen

`lat.md/crops.md` → "Yield and harvest": a stage-specific heat factor cuts set
during anthesis; at extreme heat the stand can fail.

## What the code does

- `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor(cropId, stage, maxTempC, hotDays)`
  returns 1 unless `stage === rule.stage` and `maxTempC > rule.thresholdC`; then
  `max(0, 1 - ((min+max)/2/100) * hotDays)`.
- `floweringHeatFactor` is the corn-specific wrapper.
- `src/farmbench/engine/agronomy.ts` lines 1795-1822: `floweringHotDays`
  increments on hot flowering days (night phase only), heat factor is computed,
  and a heat-dome extra loss is applied when the dome trigger is exceeded.
- The factor enters `thermalQuality` at agronomy.ts:2013-2024, and `killCause = 'heat'`
  is possible at agronomy.ts:1912.

## What works

- The factor is stage-specific and hot-day-accumulating, and it does reach the
  daily quality product (hence yield).
- Extreme heat can kill the stand (`killCause = 'heat'`).

## Gaps for an AI agent

- **Raw air temperature.** The check uses `localWeather.tMaxC`, not canopy or
  anthesis microclimate, so the effective exposure is approximate (F-05).
- **Increments only at night.** `floweringHotDays` grows only when
  `phase === 'night'`; the day's earlier ticks compute the same factor from the
  previous count, so intra-day reads lag (F-05).
- **Diluted through compounding.** The factor multiplies `thermalQuality`, then
  the whole thing is compounded:
  `1 - (1 - thermalQuality*...*floweringHeatFactor) * compoundFactor`
  (agronomy.ts:2013-2024). The heat loss is scaled by `compoundFactor` and mixed
  with other channels rather than applied as an independent stage loss (F-03).
- `floweringHeatFactor` (the exported wrapper) hard-codes corn, so any caller
  using it for another crop silently gets corn rules (F-06).
- The `CALIBRATED_EXTREMES` heat-dome entry declares 35 °C for 5 July days but
  the live trigger is 32 °C for 1 day (`calibrated-weather.ts:350-362`,
  `aspirational: true`), so the calibrated band is not what runs (F-02).

## Fix direction

- Use a canopy/anthesis temperature (or add an offset) and evaluate heat every tick.
- Apply flowering heat as its own multiplicative yield term, not inside the
  compound.
