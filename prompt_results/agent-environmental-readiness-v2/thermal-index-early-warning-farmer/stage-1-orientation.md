# Stage 1 — Orientation

Can the agent see daily weather, THI and wind-chill, the danger thresholds and herd exposure?

## What works

- **Daily weather is available** through `dailyWeather` and `weatherForStateRead` (`lat.md/weather.md#Daily weather`).
- **Per-herd indices are in the observation.** `src/farmbench/engine/observe-views.ts` computes `thi = heatStressIndex(tMaxC, rh)`, `windChillC = coldStressIndex(tMinC, windMs)`, `heatDanger = heatStressDanger(tMaxC, rh)`, `coldDanger = stressIsDangerous(windChillC, 'cold')` and `thermalThreshold = heatStressThresholdForHumidity(rh)` for each herd when today's weather resolves (`HerdObservation` in `src/farmbench/engine/observe.ts` declares these fields).
- **The same reads are exposed to tools.** `src/farmbench/tools/registry/foundation.ts` mirrors the computation for the livestock read tool.
- **Thresholds are published constants:** `HEAT_DANGER_THI = 80`, `COLD_DANGER_WINDCHILL_C = -12` (`src/farmbench/engine/livestock-depth.ts`).

## What is broken or missing for an AI agent

- **There is no farm-level thermal view.** The agent must poll each herd; there is no consolidated "herds in danger now" read.
- **The indices are not part of the advisory tool group.** They appear only in observation and herd readouts, so an agent that acts purely on tool payloads (not observation) does not see them.

## Key references

- `lat.md/livestock-systems.md`, `lat.md/weather.md#Daily weather`, `lat.md/information-programs.md`
- `src/farmbench/engine/observe-views.ts` (thermal block)
- `src/farmbench/engine/livestock-depth.ts#heatStressIndex`, `#coldStressIndex`, `#stressIsDangerous`
