# Stage 2 — Heat index

Is `heatStressIndex` real, computed from tMax and humidity, and does the heat danger band follow it?

## What works

- **The index is the standard NWS THI in Fahrenheit-equivalent units.** `heatStressIndex(tempC, rhPct)` converts to Fahrenheit, clamps humidity to 0–100 and returns `round(tempF - 0.55*(1-rh/100)*(tempF-58.34))` (`src/farmbench/engine/livestock-depth.ts#heatStressIndex`).
- **The danger band is humidity-aware.** `heatStressThresholdForHumidity(rh) = heatStressIndex(HEAT_STRESS_TEMP_C, rh)`, so the threshold rises with humidity, and `heatStressDanger(tMaxC, rh) = thi >= threshold` flags danger exactly when tMax crosses the live heat-stress temperature at that humidity (`#heatStressDanger`). This is deliberately aligned with the `>= 32 C` health band.
- **It is live.** `heatStressIndex` is called in `src/farmbench/engine/livestock-breeding.ts` (conception penalty `thiConceptionPenalty`), in observation and in the livestock readout, so it is not a dead helper.

## What is broken or missing for an AI agent

- **Two heat-danger definitions coexist.** `stressIsDangerous(index, 'heat')` compares against the fixed `HEAT_DANGER_THI = 80`, while `heatStressDanger` uses the humidity-derived threshold (e.g. ~81 at 50% RH, higher when humid). They disagree near the boundary, and only `heatStressDanger` is used at runtime; `stressIsDangerous(...,'heat')` has no caller (stage 4). An agent reading `HEAT_DANGER_THI` from docs would use the wrong number.
- **THI is rounded to an integer Fahrenheit value,** losing sub-degree resolution right at the threshold.
- **Heat danger is not the heat-mortality driver.** The Night thermal path keys off `tMaxC >= 32` and `thermalBandsForDay`, not off THI (`src/farmbench/engine/livestock-tick.ts`); THI's live effects are the breeding penalty and the advisory flag.

## Key references

- `lat.md/livestock-systems.md`, `lat.md/weather.md#Daily weather`
- `src/farmbench/engine/livestock-depth.ts#heatStressIndex`, `#heatStressThresholdForHumidity`, `#heatStressDanger`
- `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`
