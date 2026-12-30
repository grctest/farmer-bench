# 02 — Chilling accrual (weather-derived, crop-specific, cold-band only)

**Question.** Does `chillingHoursSincePlanting` accrue only in the documented cold
band, so a warm winter leaves the stand short even when calendar GDD looks
normal?

**Evidence class:** `runtime-probed` (seed-1 calendar replay + one live Night
tick), `source-verified`, `doc-verified`.

## The accrual authority

- Band and rate:
  `CHILLING_SOIL_TEMP_C = 7`, `WARM_NIGHT_CHILL_SHARE = 0.15`
  ([chill-photoperiod.ts](/workspace/farmer-bench/src/farmbench/engine/chill-photoperiod.ts:8)).
  `nightChillHoursForSoilTemp(soilTempC)` returns
  `24 * (soilTempC < 7 ? 1 : 0.15)`:
  - 6.9 °C → 24 h
  - 7.0 °C → 3.6 h (boundary falls on the warm share)
  - −2 °C → 24 h
  - 10 °C → 3.6 h
- Weather-derived proxy:
  `chillingHoursSincePlanting(plantingDay, currentDay, soilTempC, plantingYearIndex, currentYearIndex)`
  uses the same band and rate, and counts whole elapsed days across a year
  boundary
  ([agronomy.ts](/workspace/farmer-bench/src/farmbench/engine/agronomy.ts:1141)).
  Probe values: 20 days at 5 °C → 480 h; 20 days at 12 °C → 72 h; year 0 → year 2
  (2 years × 365 + 20 days at 5 °C) → 18 000 h.
- Live accrual: every Night the agronomy tick adds
  `nightChillHoursForSoilTemp(updated.soil.temperatureC)` to the stand when
  `vernalizationIncluded === true`
  ([agronomy.ts](/workspace/farmer-bench/src/farmbench/engine/agronomy.ts:2039);
  zoned path [crop-zones.ts](/workspace/farmer-bench/src/farmbench/engine/crop-zones.ts:903)).
  The accumulator is irreversible and persisted (`stand.vernalizationHours`).
- Only `winter_wheat` carries `vernalization_included: true` in the crop catalog,
  so the requirement is crop-specific; `get_field_status`'s readout also gates on
  `cropId === 'winter_wheat'` ([observe-views.ts](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:1017)).
- `quarterlyCropGdd` feeds the persisted chill counter (falling back to the
  elapsed-day proxy) into `effectiveGddForDay`, where the thermal GDD is scaled by
  `vernalizationProgress(chill, 600)`
  ([agronomy.ts](/workspace/farmer-bench/src/farmbench/engine/agronomy.ts:1195),
  [phenology.ts](/workspace/farmer-bench/src/farmbench/engine/phenology.ts:1198)).

## Live probe results (seed 1)

- One real Night tick on the zoned stand at day 250 `night`, soil temperature
  6.47 °C: both zone stands went from `vernalizationHours: 0` to `24`
  (`probe-01-orientation.seed1.out`). That is full 24 h credit because
  `6.47 < 7`.
- Seed-1 calendar replay (daily seeded weather fed through the same quarter-day
  `updateSoilWithFlux` the tick calls, planted day 250):
  - normal: 111 cold nights + 5 warm nights → **2 682 chill h** by day 365;
    calendar GDD 368.
  - +4 °C warm-winter arm: 90 cold + 26 warm → **2 254 chill h**; calendar GDD 651.
  - warming ladder (days 250–365): +6 °C → 1 968 h; +8 °C → 1 274 h;
    +10 °C → 662 h; **+12 °C → 418 h** (0 cold nights).
- So the band does work exactly as documented: warm nights accrue only the 15 %
  share, and the counter is weather-derived (not calendar).

## What is broken or missing for a warm-winter agent

- **F-07 (Medium):** the model's cold band is so permissive that a realistic mild
  winter never fails the requirement. With the shipped seed-1 weather, even a
  +10 °C shift still clears 600 h (662 h). Only a near-total absence of soil
  below 7 °C (+12 °C shift, 418 h) leaves the stand short. A farmer agent cannot
  produce the "warm winter fails the chilling requirement" failure through normal
  weather variance or a plausible climate regime.
- **F-01 (High, repeated from 01):** the accrued `vernalizationHours` is not
  visible to the agent on the default zoned run, so it cannot see the shortfall
  even when it exists.

## Notes / caveats

- The calendar replay keeps `yearIndex: 0` weather for the full 365-day horizon
  and uses the day's mean air temperature for the quarter-day soil flux (the live
  tick also applies a frost-adjusted temperature and microclimate). It is a
  faithful shape, not a bit-exact tick replay.
- `chillingHoursSincePlanting` is a fallback proxy only when a stand has no
  persisted `vernalizationHours`; the live path uses the persisted counter.

## Fix

- If a meaningful warm-winter band is intended, recalibrate the warm-night share
  (currently 15 %) or the requirement (600 h) so that an Iowa +2–4 °C winter can
  land below the threshold, or expose a climate-regime switch that drives it.
- Expose `vernalizationHours` / progress on zoned stand reads (F-01).

## Evidence

- Probe: [`probes/probe-02-chilling-accrual.seed1.ts`](probes/probe-02-chilling-accrual.seed1.ts)
  → [`probes/probe-02-chilling-accrual.seed1.out`](probes/probe-02-chilling-accrual.seed1.out);
  Night tick in [`probes/probe-01-orientation.seed1.ts`](probes/probe-01-orientation.seed1.ts).
- Source: `chill-photoperiod.ts`, `agronomy.ts#chillingHoursSincePlanting`,
  `agronomy.ts#quarterlyCropGdd`, `phenology.ts#effectiveGddForDay`.
- Docs: `lat.md/crops.md#Crop development`, `lat.md/weather.md#Daily weather`.
