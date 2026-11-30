# Findings and fixes — heat-dome extreme farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: catalogued multi-day heat dome only.

## Current findings

### F1 — High [S][A] Dome cannot fire from weather on the audit seeds
`hotDayStreak` (`events.ts:362-380`) counts days ≥ `HEAT_DOME_TRIGGER_TEMP_C = 35`, and the armed-event gate now uses `>= HEAT_DOME_REQUIRED_HOT_DAYS` with `HEAT_DOME_REQUIRED_HOT_DAYS = 1` (`events.ts:383,552`). The audited seeds peak below 35 °C, so even the relaxed one-day gate never fires from weather. **Fix:** recalibrate the trigger band to a reachable temperature or ship a seeded heat scenario that reaches it. **Positive regression:** the audit seed has at least one qualifying hot day and a dome event fires at night. **Negative regression:** a control year below the band fires no dome.

### F2 — High [S] No multi-day tMax injection couples weather to the event window
`applyClimateRegime`/`applyClimateRegimeState` (`weather.ts`) apply multipliers and a single-day heat spike; `hotDayStreak` reads `weatherForRunDay` separately. Arming a dome does not inject consecutive hot days into the weather authority, so the event window and daily tMax remain uncoupled. **Fix:** couple the armed-dome window to a bounded severity-scaled multi-day tMax uplift on one shared weather authority. **Positive regression:** an armed dome produces consecutive tMax ≥ trigger on the affected days. **Negative regression:** no armed dome leaves the seeded temperature series unchanged.

### F3 — High [S][A] Profit lens injects yield rather than pricing a dome decision
`lensCounterfactuals['heat-dome-extreme-farmer']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:762-765`) is `cropLens(..., 160, 40, ['shaded','heat-dome'])`, pricing an injected 160 vs 40 bu/ac; the published seeds in `docs/reference/scripted-year-baseline.json` are unprofitable. **Fix:** real dome-vs-control driver using `arm_disaster_campaign`, with a published NAV band and a profitable seed. **Positive regression:** dome arm NAV < control arm NAV at identical soil and planting. **Negative regression:** equal-dome arms return equal NAV.

## Resolved since the prior audit

- **Former D-05 — strict `===5` gate:** RESOLVED. `events.ts:552` uses `>= HEAT_DOME_REQUIRED_HOT_DAYS`, with `HEAT_DOME_REQUIRED_HOT_DAYS = 1` (`:383`); public arming via `arm_disaster_campaign` is live. [S]
- **Former D-06 — interval/severity not published:** RESOLVED. `get_extreme_outlook` (`tools/registry/events.ts:94-147`) publishes trigger, `annualProbability` and severity midpoint. [S]
- **Former D-03 — impact bands not causal:** RESOLVED. `agronomy.ts:1178` reads `activeDome?.impactBandMidpoint` as `domeLossPerDay` and applies `floweringHeatFactor * (1 - domeLossPerDay)` at `:1427`. [S]
- **Former D-04 — compounding not causal:** RESOLVED. `agronomy.ts:1171` reads `compoundLossFactor(state)` and folds the compound factor into the crop-stress path; `compoundLossFactor` (`events.ts`) is stamped on events. [S]

## Verified working (not findings)

The dome is catalogued with trigger/interval/severity bands (`calibrated-weather.ts:283-321`, `events-breadth.ts`); `get_extreme_outlook`/`get_disaster_campaign` publish bands and compound factor; heat-kill mutates stands (`agronomy.ts:1386-1412`); severity midpoint and compound factor now reach crop stress. No runtime probe or artifact regeneration.
