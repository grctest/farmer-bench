# 04 — Anthesis heat

## Scope

Flowering heat factor and heat kill at anthesis; does extreme heat during
bloom destroy pollination?

## What works

- **The heat response curve is live and stage/gated.** `FLOWERING_HEAT_RULES`
  and `floweringHeatYieldFactor` (`src/farmbench/engine/timing-curves.ts:585,678`)
  are consumed by `evaluateCropKillGates` (`src/farmbench/engine/crop-kill-gates.ts:140`),
  which is called from both whole-field and zoned agronomy
  (`src/farmbench/engine/agronomy.ts:1889`, `src/farmbench/engine/crop-zones.ts`).
  - Runtime probe (corn `VT_R1`): 31/32 °C → 1.000; 33–38 °C with 1, 2, 4 hot
    days → 0.925, 0.850, 0.700. In `evaluateCropKillGates` at 40 °C the verdict
    reached `killCause: 'heat'` (kill threshold 38, strict `>`).
  - `floweringHotDays` increments only on the **night** tick when
    `tMaxC > thresholdC`, and per-crop `minimumHotDays` gates the loss
    (`floweringHeatMinimumHotDays`, `crop-kill-gates.ts:67`). The resolved
    F34-01 split is confirmed: the dome arming constant
    `HEAT_DOME_REQUIRED_HOT_DAYS = 5` no longer gates crop heat kill.
  - Evidence: runtime-probed.
- **Heat loss reaches crop yield.** The `floweringHeatFactor` verdict is folded
  into `thermalQuality` (`agronomy.ts:2053`) and the daily quality product,
  so it reduces biological yield; the heat kill sets `stage: 'failed'`,
  `deathCause: 'heat'`.
- **Heat-dome impact adds to the band.** `createEventSystem` publishes
  `impactBandMidpoint` (0.075) and `tMaxUpliftC` (9 °C for high severity)
  (`src/farmbench/engine/events.ts:830-870`); agronomy passes
  `events: state.events` into `weatherForRunDay` (`agronomy.ts:1299-1304`)
  and feeds `domeLossPerDay` into `evaluateCropKillGates`, so a dome at
  flowering multiplies the loss and can kill.
- **Observation surfaces heat damage.** `crop:flowering_heat:<field>` alerts
  on `floweringHotDays` and the factor (`src/farmbench/engine/observe-alerts.ts:1607`),
  and `get_field_status` exposes `floweringHotDays` in the field read.

## What is broken or missing for an AI agent

1. **Anthesis heat never reaches bee pollination.** `canonicalPollinationFactor`
   (`src/farmbench/engine/agronomy-field-weather.ts:12`) accepts only
   crop/hives/acres/weather and has no `floweringHeatFactor` parameter, and
   `pollinationFactor` (`bees.ts:747`) consumes only a weather flight factor.
   Runtime probe: `canonicalPollinationFactor` returned **1.000** at
   tMin/tMax 20/33, 25/38 and 30/42; `forageWeatherFactor` saturated at 1.0
   by mean 25 °C. So the pollutant heat factor changes crop yield but does
   **not** reduce bee pollination service.
2. **Anthesis heat never reaches honey or colony health.** `createApiarySystem`
   computes its day's weather at `bees.ts:1169` without `events`/`tick`, and
   `forageIndex` only drops above the 35 °C `FORAGE_MAX_BLOOM_TEMP_C`
   (0.65 at 33–35 °C, 0.2 above 35 °C). A 33 °C anthesis day (above the 32 °C
   corn/soybean threshold) is invisible to honey; only a >35 °C day (e.g. a
   heat dome's 9 °C uplift would do it) reduces it — and the apiary tick does
   not even see the dome's uplift. Runtime probe: heat dome event at day 130
   left apiary weather at 31.9 °C and honey unchanged.
3. **The heat dome uplift is absent from the observation and apiary weather.**
   Observation `weather.tMaxC` was 31.9 °C on a day whose agronomy-resolved
   tMax was 40.9 °C. An agent planning hive/field work sees the wrong
   temperature. (Also reported in [01-orientation.md](01-orientation.md).)
4. **There is no pre-bloom warning; the alert is retrospective.**
   `crop:flowering_heat` fires only after `floweringHotDays >= 1`, i.e. after
   the first hot day has already been scored, and advises irrigation even
   though no irrigation path reduces `floweringHeatFactor`. The alert's
   `enablingTool` is only `get_field_status`, with no actionable heat hedge.
5. **The heat kill threshold is strict (`>`), so exactly 38 °C misses the kill.**
   Corn's `killThresholdC` is 38 and the gate tests `tMaxC > 38`; a 38.0 °C
   day is treated as non-lethal. (Calibration edge worth confirming.)

## How to fix it

- Thread the flowering heat verdict into pollination: extend
  `canonicalPollinationFactor` with an optional `floweringHeatFactor` (or a
  `heatLoss` argument) and multiply it into the returned factor; update the
  flowering-stage tick (`agronomy.ts:1433`), zoned tick (`agronomy.ts:2303`),
  and harvest completion (`crop-completion-harvest.ts:237`) to pass it.
- Pass `events: state.events, tick: completedClock.ticks` into the apiary
  tick's `weatherForRunDay` call (`bees.ts:1169`), and into
  `buildObservationContext`'s `todayWeather` and `projectApiaryBlocks`'s
  weather source, so a heat dome's uplift is visible.
- Make the heat at anthesis affect pollination contract settlement and honey
  (see [05-pollination-contracts.md](05-pollination-contracts.md)).
- Add a forecast-driven pre-bloom heat alert (use `forecastWeather` +
  `FLOWERING_HEAT_RULES[group].thresholdC`) that fires before flowering.
- Decide whether the lethal condition should be `>=` at `killThresholdC`; if
  so, change `crop-kill-gates.ts:258` and the matching test.

## References

- `lat.md/crops.md` — Planting timing and weather losses; Crop development
- `lat.md/events-markets.md` — heat-dome event and `floweringHeatYieldFactor`
- `lat.md/weather.md` — Field weather, forecasts, per-field settlement
- `lat.md/livestock.md` — Apiary `pollinationFactor`
- Source: `timing-curves.ts`, `crop-kill-gates.ts`, `agronomy.ts`,
  `agronomy-field-weather.ts`, `crop-completion-harvest.ts`, `bees.ts`,
  `apiary-quality.ts`, `events.ts`, `observe-alerts.ts`
