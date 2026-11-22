# Stage 3 — Cold index

`coldStressIndex` mirrors the heat helper: defined, re-exported, and never called. Live cold losses use a `tMinC`-only band that ignores wind, so the persona's wind-chill warning would not track the damage the engine actually applies.

## What works

- `coldStressIndex(tempC, windMps)` is defined at `src/farmbench/engine/livestock-depth.ts:248` as `Math.round(tempC - windMps)` — a temperature-minus-wind wind-chill proxy. [[lat.md/nutrient-herd-detail#Body condition and hazards]]
- It is re-exported from `src/farmbench/engine/livestock.ts:607`, alongside its two siblings, in the explicit re-export block (`:600-619`).
- Cold damage is live: `thermalBandsForDay` (`src/farmbench/engine/livestock-ration.ts:787-811`) adds `thermalMortality += 0.03/365` and `thermalHealthPenalty += 1.5` when `tMinC <= -20`, plus `+= 0.5` health penalty when `tMinC <= -15`. `mitigateThermalLoad` (`:743-771`) treats the cold leg separately (all load when `tMaxC < 32`) and scales it by `shelterThermalRelief(...).coldFactor` for windbreak/barn shelter. [[lat.md/livestock-systems#Housing and grazing]]
- A separate, observable cold-water mechanic exists: `waterFreezeFraction(tMinC, heated)` is applied in `thermalReserveForHerd` (`livestock-tick.ts:186-195`), so the agent can at least see water-quality effects downstream.

## What is broken or missing for an AI agent

- **Zero callers.** The same whole-tree `git grep` shows no invocation of `coldStressIndex` outside its definition and re-export. It is dead code.
- **Wind is ignored by the live band.** `thermalBandsForDay` reads only `tMinC` (`livestock-ration.ts:796-804`); `DailyWeather.windMs` (`weather.ts:31`) never enters herd cold stress. A windy but mildly cold day — exactly when wind-chill would warn — produces no penalty, so an index warning would be disconnected from loss.
- **The formula is not wind-chill.** `tempC - windMps` is a linear subtraction, not the standard wind-chill temperature (which is nonlinear in `v^0.16` and only valid below a temperature/wind cutoff), and its integer output has no band definition.
- **Cold shelter relief is hidden behind standing state.** `mitigateThermalLoad` only helps herds that already have `shelterKind` set; there is no warning that tells the agent to set it before the cold lands (see [stage 6](stage-6-response.md)).

## How to fix

- Compute `coldStressIndex(weather.tMinC, weather.windMs)` in `thermalReserveForHerd` (`livestock-tick.ts:142`) and use it as the cold danger signal in `thermalBandsForDay` (`livestock-ration.ts:787`), replacing the bare `tMinC <= -15/-20` comparisons.
- Adopt a calibrated wind-chill formula with an explicit cold-danger threshold, and publish both the index and the threshold through `buildObservation` (`observe.ts:667`).
- Emit a pre-loss alert when the cold index crosses the threshold, naming `manage_livestock action=shelter` as the enabling tool, so windbreak/barn relief is a response to a warning rather than a standing guess.

## Evidence

Source-verified: `livestock-depth.ts:248`; `livestock.ts:607` (re-export); whole-tree `git grep` for the three spec symbols; `livestock-ration.ts:743-771,787-811`; `livestock-tick.ts:142,156,186-195`; `weather.ts:31`. Runtime probe unavailable (environment EIO), see folder README.

[[lat.md/weather#Daily weather]] [[lat.md/livestock-systems#Housing and grazing]]
