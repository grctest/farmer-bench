# Stage 2 - Thermal band detection

## What works (source-verified)

- `src/farmbench/engine/livestock-ration.ts#thermalBandsForDay` (1121-1167)
  returns tMax/tMin plus thermal mortality and health penalty from the day's
  weather, adding a humidity health load on the same 32 C band; the Night tick
  consumes it (`livestock-tick.ts:228-252`).
- `#heatIntakeFactor` (936-992) slides the intake factor from 1.0 at 32 C to
  0.7 at 38 C, then applies humidity uplift, ventilation hours, density and a
  no-water term - all from persisted state, never bare caller arguments.
- `#heatFertilityFactor` (886-909) and `#conceptionProbability` (532-565) sit on
  the NWS THI curve; `HEAT_BANDS` (831-840) publishes onset/floor temperatures.
- `#shelterThermalRelief` (1184-1225) gives per-shelter heat/cold factors, and
  the cold side is symmetric (`livestock-tick.ts:233-252`).
- The heat-dome trigger constants are `HEAT_DOME_TRIGGER_TEMP_C = 32` and
  `HEAT_DOME_REQUIRED_HOT_DAYS = 5` (`events.ts:527-534`) - note
  `lat.md/weather.md` still says one hot day, a stale doc line.

## Gaps for an agent

- `HEAT_BANDS` and the shelter relief table are engine-internal; the only
  published number is the humidity-matched THI threshold (L1).
- Three THI/danger notions coexist: the live `heatStressDanger` (32 C
  humidity-matched), `HEAT_DANGER_THI = 80` (reachable only through an uncalled
  heat branch), and `HEAT_BANDS.heatDangerThi` (unread). The first is live; the
  other two are dead/duplicated (L1).
- The heat-dome uplift is not in the bands the herd sees (H1).

## Verdict

**Functional**: bands are computed every day and feed health, condition,
mortality and production.
