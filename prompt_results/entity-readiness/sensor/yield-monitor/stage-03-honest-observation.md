# Stage 3 - Honest observation

`sensorNoiseMultiplier` prices a noisy yield view from the published accuracy, and the
hidden yield draw never leaks into an observation or a prompt.

## Evidence matrix

| Gate | Result | Evidence (file:line) | Evidence class |
| --- | --- | --- | --- |
| Exposed - noise band | Pass | `noiseMultiplier: 0.6` for yield_monitor, info-sensors.ts:67 | source-verified |
| Executed - band applied | Pass | `sensorNoiseMultiplier` multiplies active matches and clamps to `[0.15, 1]`, info-sensors.ts:185-202 | source-verified |
| Executed - field scoping | Pass | field sensor only applies when `sensor.fieldId === fieldId`, info-sensors.ts:195 | source-verified |
| Executed - dedupe | Pass | `seen` key `sensorId:fieldId`, info-sensors.ts:192-199 | source-verified |
| Effective - scouting | Pass | `scoutingSensorMultiplier` for `stand`/`pest`/`weed`/`moisture`, info-sensors.ts:205-231; used field-work.ts:830; separate call site info-economy.ts:642-651 | source-verified |
| Effective - strip trial | Pass | `sensorNoiseMultiplier(...['field_sensor'], field.id, current)` feeds trial `noiseMultiplier`, info-economy.ts:944-955 | source-verified |
| Effective - noise reaches result | Pass | `plotError = 0.08 * trial.noiseMultiplier`, strip-trials.ts:464 | source-verified |
| No truth leak | Pass | scouting record is a noisy observation (info-economy.ts:661-668); strip-trial yields are a seeded synthetic model, not canonical field yield (strip-trials.ts:447-522) | source-verified |
| Observable | Pass | multiplier echoed in tool output, info-economy.ts:746-748; get_sensors lists multiplier, info-economy.ts:425-429 | source-verified |
| Prompt exposure | Stale claim | `buildDayPrompt` has no sensor/subscription reference, prompt.ts:492-...; exposure is via tools, not the day prompt | source-verified |

## Trace

- Public tool/action: `scout_field_visit` (info-economy.ts:592), `run_strip_trial`
  (info-economy.ts:829), `get_sensors` (info-economy.ts:412).
- Registration/availability: phase `*`, observe domain, no predicate.
- Handler: info-economy.ts:598-750 (scouting), :829-1018 (trial).
- Engine mutation: `createScoutingRecord` (scouting.ts) and `createStripTrialRecord`
  (strip-trials.ts:96-131).
- Scheduler/Night: `settleStripTrialsNight` (strip-trials.ts) settles trial years.
- Persisted state/invariants: `infoNetwork.scoutingHistory`, `infoNetwork.stripTrials`,
  `state.stripTrials`; `assertStripTrials`.
- Observation/alert: scouting observation, `get_trial_results`, `stripTrialAlerts`.
- Ledger/NAV: scout/trial costs via `payCash`.
- Symbols: `sensorNoiseMultiplier`, `sensorKindsForFocus`, `scoutingSensorMultiplier`,
  `trialYearResult`, `stripTrialEstimate`.
- Evidence class: source-verified; runtime not re-probed.

## Notes

The monitor genuinely tightens the noise of the trial plot error and of field scouting, and the
data returned is the noisy estimate, not the hidden draw. One inconsistency is recorded:
`scout_field_visit` hand-writes its moisture kinds as `['weather_station','soil_probe']`
(info-economy.ts:646-648), omitting `field_sensor`, while `sensorKindsForFocus('moisture')`
includes it (info-sensors.ts:209-211) - YM-05.
