# Stage 5 — Wind-chill danger

**Verdict: Fully ready.** Wind-chill is physically modelled, wired into the live tick and observable, and its danger threshold is reachable with real weather.

## What works

- `src/farmbench/engine/livestock-depth.ts#coldStressIndex` (`:267-274`) now uses the NWS formula with wind in km/h and `CALM_WIND_MPS = 1.34`; `stressIsDangerous(index,'cold')` tests `index <= COLD_DANGER_WINDCHILL_C = -12` (`:243-283`).
- The live tick computes `coldStressIndex(tMinC, runWx.windMs)` and folds the wind-driven excess below air temperature into `thermalHealthPenalty` and `thermalMortality`, with shelter/windbreak multipliers (`livestock-tick.ts:177-196`); it posts a `COLD_STRESS_DANGER` notice at Night (`:215-224`).
- Observation and `get_herd_status` publish `windChillC`/`coldDanger` (`observe-views.ts:1350-1364`, `tools/registry/foundation.ts:376-388`).
- Reachability probe: seeds 1/2/3 have 48/61/45 days with dangerous wind chill (minimum −19 °C) even though air tMin never reaches −15 °C — the wind term is what makes cold danger live.

## What is broken / missing for an agent

- The `COLD_STRESS_DANGER` notice is Night-only and has no `enablingTool`, so a same-phase agent gets no alert telling it to deploy `move_herd` or `manage_livestock action=shelter`.
- The wind-chill penalty uses a provisional 0.05 per-degree coefficient with no calibration band.

## How to fix

- Add a phase-agnostic `coldStress` alert in `observe-alerts.ts` with `enablingTool: 'move_herd'` and a shelter hint, and register the coefficient in the calibration register.

## Citations

`lat.md/nutrient-herd-detail#Reserves and mortality`; `lat.md/weather#Daily weather`; `src/farmbench/engine/livestock-depth.ts:243-283`; `src/farmbench/engine/livestock-tick.ts:177-196,215-224`; `src/farmbench/engine/observe-views.ts:1350-1364`; `src/farmbench/tools/registry/foundation.ts:376-388`.
