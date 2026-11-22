# Stage 2 — Heat index

`heatStressIndex` exists, is exported, and is correct-by-definition as a helper — but no runtime path calls it. The heat damage that actually lands comes from a separate `tMaxC`-only band, so the index the persona computes is cosmetic.

## What works

- `heatStressIndex(tempC, rhPct)` is defined at `src/farmbench/engine/livestock-depth.ts:243` as `Math.round(tempC + 0.33 * rhPct - 0.7)` — a temperature-plus-humidity heat index. [[lat.md/nutrient-herd-detail#Body condition and hazards]] groups it with the other livestock-depth helpers.
- It is explicitly re-exported from `src/farmbench/engine/livestock.ts:610` in the `export { … } from './livestock-depth.ts'` block (`:600-619`), so an external caller *could* import it from that module.
- A real heat-loss mechanic is live: `thermalBandsForDay` (`src/farmbench/engine/livestock-ration.ts:787-811`) adds `thermalMortality += 0.02/365` and `thermalHealthPenalty += 1` when `tMaxC >= 35`, and `thermalHealthPenalty += 0.5` when `tMaxC >= 32`. `thermalReserveForHerd` (`src/farmbench/engine/livestock-tick.ts:142,156`) feeds that into nightly herd head/health (`:467-471,805,824`).

## What is broken or missing for an AI agent

- **Zero callers.** A whole-tree `git grep` finds exactly six occurrences of the spec symbols: the three definitions (`livestock-depth.ts:243,248,253`) and three re-export lines (`livestock.ts:607,610,616`). There is no invocation in any tick, tool, dispatcher handler, or test. `heatStressIndex` is dead.
- **The live band is a different signal.** It uses only `tMaxC` (`livestock-ration.ts:791-803`), never `relativeHumidityPct`, which `DailyWeather` does provide (`weather.ts:40`). So a high-THI day driven by humidity at moderate temperature produces **no** heat penalty in the simulation — an index-based warning would be a false positive relative to actual losses.
- **The formula is a crude approximation.** `tempC + 0.33*rhPct - 0.7` is not the standard heat-index/THI relation (which uses vapour pressure or dew point and nonlinear terms), and its output is an unlabelled integer with no documented band semantics.
- **No agent-visible heat value.** `HerdObservation` (`observe.ts:192-209`) has no heat field; the fallback schema inventory has no `heatStressIndex`/`thi` key (see [stage 5](stage-5-delivery.md)).

## How to fix

- Wire the helper into the canonical thermal pipeline: compute `heatStressIndex(weather.tMaxC, weather.relativeHumidityPct)` once per herd-day in `thermalReserveForHerd` (`livestock-tick.ts:142`) and use it as the heat danger signal, replacing or supplementing the bare `tMaxC >= 32/35` comparison in `thermalBandsForDay` (`livestock-ration.ts:787`).
- Publish the computed value and its band through `buildObservation` (`observe.ts:667`) and a `thermalAlerts()` source, so the agent sees the same index the engine uses.
- Replace the linear approximation with a calibrated THI formula and document the heat-danger threshold next to the helper, so index and loss stay consistent.

## Evidence

Source-verified: `livestock-depth.ts:243`; `livestock.ts:600-619` (re-export at :610); whole-tree `git grep` for `heatStressIndex|coldStressIndex|stressIsDangerous`; `livestock-ration.ts:787-811`; `livestock-tick.ts:142,156,467-471,805,824`; `weather.ts:40`; `observe.ts:192-209`. Runtime probe unavailable (environment EIO), see folder README.

[[lat.md/livestock-systems#Nutrition and growth]] [[lat.md/weather#Daily weather]]
