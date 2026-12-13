# Stage 3 — Honest observation

The published band is honest and the hidden yield draw does not leak: the strip-trial estimate
publishes noisy means, differences, standard errors and an 80% interval derived from the stored
noise multiplier, never the local `trueYieldA/trueYieldB`. The gap is that no per-pass yield
observation exists for the monitor to sharpen.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Published multiplier | `publishedSensorNoiseMultiplier` `info-sensors.ts:101-105` | source-verified |
| Combined band | `sensorNoiseMultiplier` `info-sensors.ts:185-202` (0.6 for this kind, clamped ≥ 0.15) | source-verified |
| Residual pricing | `sensorResidualCents` `info-sensors.ts:254-266`: `yield_monitor → 42,000¢`; kind `field_sensor` would map to the rain gauge (18,000¢) only as a fallback | source-verified |
| Trial noise capture | `run_strip_trial` multiplies `sensorNoiseMultiplier(info.sensors, ['field_sensor'], ...)` by the agronomy subscription multiplier and stores it on the record (`info-economy.ts:946-971`) | source-verified |
| Noisy plot yields | `trialYearResult`: `plotError = 0.08 * trial.noiseMultiplier`; yields are `trueYield + normal(...)` (`src/farmbench/engine/strip-trials.ts:440-500`) | source-verified |
| Honest estimate | `stripTrialEstimate` publishes mean difference, standard error, `confidence80` from the noisy yearly results (`strip-trials.ts:172-233`); truth variables stay local to `trialYearResult` | source-verified |
| No per-pass yield view | no sensor reference in harvest code (`harvest.ts`, `harvest-summary.ts`, `crop-completion-harvest.ts`); no `perPass`/`yieldObservation` symbol anywhere under `src/farmbench` | source-verified |
| Monitor identity | `grep yield_monitor` finds only catalog, kind mapping, invariants and schema entries - no monitor-specific mechanic | source-verified |
| Prompt surface | `buildDayPrompt` (`src/farmbench/providers/prompt.ts:494`) has no sensor content; the view reaches the agent only through tools | source-verified |

## Trace

- Public action: `run_strip_trial`, `get_trial_results`, `scout_field_visit`, `get_sensors`.
- Handler: `info-economy.ts:838-1059`.
- Engine mutation: trial record stores `noiseMultiplier`.
- Scheduler/Night: `settleStripTrialsNight` writes settled results and the recommended variety
  (`strip-trials.ts:328-380`).
- Persisted state/invariants: `StripTrialRecord` bounded by `MAX_STRIP_TRIALS = 12`
  (`info-economy.ts:113`).
- Observation: `StripTrialEstimate` (means, SE, CI, confidence band).
- Ledger/NAV: trial cost and owner hours (`info-economy.ts:979-998`).
- Evidence: source-verified.

## Findings

- **YM-01 (High):** the catalog description advertises "Per-pass yield and stand observations"
  (`info-sensors.ts:68-69`), but no per-pass yield observation exists: harvest code reads no
  sensors, and the monitor's only live effect is the generic `field_sensor` kind (scouting and trial
  plot noise). The advertised yield-observation capability is dead.
- **YM-02 (Medium):** moisture scope disagrees: `sensorKindsForFocus('moisture')` includes
  `field_sensor` (`info-sensors.ts:209-211`) while `scout_field_visit` excludes it
  (`info-economy.ts:648-652`); unlike the rain gauge the monitor is not counted in irrigation advice
  (`moistureNoiseMultiplier` accepts `soil_probe|soil_moisture|weather_station`,
  `sensor-irrigation.ts:171-176`). Same root cause as the rain-gauge RG-01.
- **YM-09 (Low):** if a monitor's catalog definition were missing, NAV would price kind
  `field_sensor` as the rain gauge (18,000¢) rather than 42,000¢ via `sensorResidualCents`
  (`info-sensors.ts:255-262`) - conservative, but a silent underprice of the asset.

## Verdict

**Partially functional.** Honest, non-leaking estimates: pass. Per-pass yield observation: absent
(YM-01).
