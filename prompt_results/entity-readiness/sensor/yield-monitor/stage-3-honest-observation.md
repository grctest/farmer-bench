# Stage 3 — Honest observation

**Verdict: Partially functional (YM-01).** The published 0.6 noise factor is real, is derived from the catalog, and lowers paid scouting noise and strip-trial plot noise; the hidden yield draw is not published. But the catalog's headline "per-pass yield observations" has no live tool or output, so the advertised data product is dead.

## Complete trace

| Aspect | Current reality (source-verified) |
|---|---|
| Public tool / action / schema | `get_sensors` (`info-economy.ts:430-465`) publishes catalog and installed multipliers; `scout_field_visit` (`:628-786`, focus `pest\|weed\|nutrient\|moisture\|stand`) and `scout_field` (`field-work.ts:699-...`) publish noisy observations; `run_strip_trial` / `get_trial_results` (`info-economy.ts:865-1055`, `:1061-1091`) publish bounded trial estimates. |
| Registration / availability predicate | All `observe`/`*` (except `scout_field` = `field_work`/`*`), single entries merged at `registry.ts:145`, admitted by `isAgentAdmitted`, exported by `exportToolSchemas`. No placeholder/shadow. |
| Handler | Scouting noise from `sensorNoiseMultiplier`/`scoutingSensorMultiplier`; strip-trial noise from `sensorNoiseMultiplier(info.sensors, ['field_sensor'], …)` (`info-economy.ts:979-991`); weather from `weatherSensorMultiplier` (`observe.ts:540-543`); advice from `weatherSensorMultiplier`/`marketSensorMultiplier` (`info-advice.ts:547-549`). |
| Engine mutation | Observations persist as `ScoutingRecord` (`engine/scouting.ts#createScoutingRecord` :251-273) and noisy `StripTrialRecord` (`createStripTrialRecord` :994-1004). Reading does not mutate canonical yield. |
| Scheduler / Night caller | `get_trial_results` reports yearly results after crop-year completion (`stripTrialEstimate` :1086-1088); no Night job dedicated to sensors. |
| Persisted state / invariants | `infoNetwork.scoutingHistory`, `infoNetwork.stripTrials`, `infoNetwork.sensors`; `ScoutingObservation` values/errorBand (`info-state.ts#ScoutingObservation` :62-71) carry only noisy values; canonical yield lives in `engine/yield.ts#yieldPotential/#harvestedYield` per `lat.md/crops.md#Yield and harvest` :54-60. |
| Observation / alert | `get_sensors` lists active/expired and multipliers; no sensor expiry alert in `engine/observe-alerts.ts` (no sensor match). Agent discovers state via tools rather than the day prompt — `providers/prompt.ts#buildDayPrompt` has no sensor-specific section (source-verified absence). |
| Ledger / NAV settlement | Each observation (scouting/trial) pays cash once via `payCash`; sensor purchase residual is Stage 5. |
| Exact source symbols | `info-sensors.ts#publishedSensorNoiseMultiplier` :101-105, `#sensorNoiseMultiplier` :203-220, `#scoutingSensorMultiplier` :237-249; `info-economy.ts:679-697, 979-991`; `field-work.ts:844-859`; `strip-trials.ts#trialYearResult` :441-528; `observe.ts#buildObservation` info slice :4114-4167. |
| Evidence class | source-verified (no runtime probe). |

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_sensors`, `scout_field_visit`, `run_strip_trial`, `get_trial_results` are single admitted tools. |
| Reachable | Pass | No hidden prerequisite; cash/owner-hours gates return enabling hints. |
| Executed | Pass | Noise term computed from installed sensors at handler time; applied to observed values/bands. |
| Effective | Partial (YM-01) | Scouting and strip-trial noise do change; no per-pass yield observation is produced anywhere. |
| Observable/recoverable | Pass | Noisy observations/bands published; `get_sensors` lists installed units and multipliers. |
| Settled/durable | Pass | Observations are advisory (`basis: advisory-projection`, `settlementInput: false` in `observe.ts:ADVISORY_PROJECTION_BASIS`); harvest truth unchanged. |
| Repeatable/economical | Partial (static) | Repeat reads work; advertised per-pass product never exists. Runtime not re-probed. |

## Truth-leak check (source-verified — resolves prior RESOLVED-S1/S2/S3)

`strip-trials.ts#trialYearResult` :441-528 computes hidden `trueYieldA`/`trueYieldB` (:463-464) and per-plot noisy draws (:468-505), but publishes only `meanYieldA`, `meanYieldB`, `difference`, `standardError` and an 80% CI (:514-527). `scouting.ts#scoutingObservation` publishes noisy values plus `errorBand` (:189-239). No published field reads the hidden yield draw. No sensor helper is called by `engine/yield.ts` or `engine/harvest.ts`. **No leak found.**

## YM-01 detail

The catalog description (`info-sensors.ts:68-69`) reads "Per-pass yield and stand observations; makes strip-trial results more precise." A source-wide search for per-pass yield tools/outputs finds only this description: there is no `get_yield_monitor_read`-style tool, no per-pass field in any published observation, and `providers/prompt.ts#buildDayPrompt` carries no sensor section. Stand observations do exist via `scout_field_visit(focus=stand)` (`scouting.ts:182-183` standFraction/cumulativeQuality), and strip-trial mean yield bands exist via `get_trial_results`, but neither is a per-pass yield reading. This is a dead advertised capability (High).
