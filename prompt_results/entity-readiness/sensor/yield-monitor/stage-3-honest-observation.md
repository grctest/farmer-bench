# Stage 3 — Honest observation

## Scope

`sensorNoiseMultiplier` and `sensorResidualCents` price a noisy yield view from published accuracy; the hidden yield draw never leaks into an observation or a prompt.

## Gate result

| Gate | Result | Basis (evidence class) |
|---|---|---|
| Exposed | **PARTIAL** | The monitor's published accuracy (`noiseMultiplier: 0.6`) is on the catalog row and on the installed record; `sensorNoiseMultiplier` is exported (`info-sensors.ts:203-220`). But no tool publishes the monitor's *effective* noise for the yield/trial/scouting focus; the agent must read the catalog and infer (`get_sensors` returns no per-focus multiplier — YM-08) (`source-verified`). |
| Reachable | **PASS** | `buy_sensor('yield_monitor', field_id)` reaches an installed monitor (`info-economy.ts:281-424`); the multiplier is applied to strip trials (`:1061-1072`), pest scouting (`field-work.ts:857`) and stand/pest/weed scouting visits (`info-economy.ts:760-769`) (`source-verified`). |
| Executed | **PASS** | `sensorNoiseMultiplier` multiplies active matching-kind sensors, dedupes by `sensorId:fieldId` and clamps to `[0.15, 1]` (`info-sensors.ts:203-220`). A single yield monitor on the field yields exactly 0.6 (`source-derived`). |
| Effective | **PARTIAL** | A real per-pass yield observation does **not** exist (YM-01): harvest completion, `harvestExplainView`, `harvestSummaries` and `get_field_status` never read sensors. The monitor is effective on strip-trial plot error (`0.08 × noiseMultiplier`, so 0.048), on `scout_field` pest observations and on `scout_field_visit` pest/weed/stand noise. A `moisture` visit ignores it despite `sensorKindsForFocus` listing `field_sensor` (YM-02) (`source-verified`). |
| Observable / recoverable | **PASS (with Low drift)** | Observation `info.sensorCoverage` publishes installed sensor metadata and the market/weather multipliers but no field-yield or trial multiplier; expired sensors are listed unfiltered there (YM-12). `get_sensors` lists expiry and noise multiplier (`source-verified`). |
| Settled / durable | **PASS** | `sensorResidualCents('yield_monitor') = 42,000¢` (`info-sensors.ts:272-284`) and `sensorCapitalCents` values an installed monitor at catalog cost while live, never above purchase (`scoring.ts:389-406`) (`source-verified`). |
| Repeatable / economical | **N/A** | This stage is observational; economics are Stage 5. |

## Noise consumers (which reads actually change)

| Consumer | Sensor kinds admitted | Yield monitor applies? | Symbol | Evidence |
|---|---|---|---|---|
| `run_strip_trial` → `StripTrialRecord.noiseMultiplier` | `['field_sensor']` | **yes** (×0.6; ×0.432 with a rain gauge) | `info-economy.ts:1061-1072` | source-verified |
| `scout_field` (field_work pest read) | `sensorKindsForFocus('pest') = ['field_sensor']` | **yes** | `field-work.ts:857`; `info-sensors.ts:223-234` | source-verified |
| `scout_field_visit` focus pest/weed/stand | inline `['field_sensor']` | **yes** | `info-economy.ts:760-769` | source-verified |
| `scout_field_visit` focus moisture | inline `['weather_station','soil_probe']` | **no** (disagrees with helper — YM-02) | `info-economy.ts:764-765` | source-verified |
| `scout_field_visit` focus nutrient | inline `['soil_probe']` | no | `info-economy.ts:762-763` | source-verified |
| `moistureNoiseMultiplier` / irrigation advice | `soil_probe`, `soil_moisture`, `weather_station` | no (`sensorLive` excludes `yield_monitor`) | `sensor-irrigation.ts:192-257` | source-verified |
| `weatherSensorMultiplier` / `marketSensorMultiplier` | station / terminal | no | `info-sensors.ts:252-266` | source-verified |
| Harvest completion, yield potential, yield explain, harvest summaries | none | **no** (no sensor import) | `crop-completion-harvest.ts`, `observe-views.ts` | source-verified |

## End-to-end trace

| Step | Detail | Symbol / location | Evidence |
|---|---|---|---|
| Public tool + schema | `buy_sensor` installs; `run_strip_trial`, `get_trial_results`, `scout_field`, `scout_field_visit` consume noise | `info-economy.ts:273-426`, `:709-...`, `:944-1134`, `:1140-1174`; `field-work.ts:708-...` | source-verified |
| Availability | All phase `*`, domain `observe`/`field_work`; no hidden prerequisite | `registry.ts:1092-1150` | source-verified |
| Validation / normalization | `sensorNoiseMultiplier` inputs come from persisted state, not caller args | `info-economy.ts:1061-1072` | source-verified |
| Handler | noise = clamp(0.15, sensorNoiseMultiplier × subscriptionNoiseMultiplier) | `info-economy.ts:1061-1072`, `:760-778` | source-verified |
| Engine mutation | `createStripTrialRecord` stores the noise multiplier; `createScoutingRecord` stores it and draws a noisy observation | `strip-trials.ts:95-128`; `scouting.ts:251-273` | source-verified |
| Scheduler / Night | `settleStripTrialsNight` recomputes estimates from the persisted noise multiplier | `strip-trials.ts:329-395`; `finance-system.ts:187` | source-verified |
| Persisted state | `StripTrialRecord.noiseMultiplier`; `ScoutingRecord.noiseMultiplier` and noisy values | `info-state.ts:24-39`; `scouting.ts:63-...` | source-verified |
| Observation / alert | `get_trial_results` → `stripTrialEstimate` (noisy means + 80% CI); scouting values + `precision`; `get_observation.info.sensorCoverage` | `strip-trials.ts:173-236`; `scouting.ts`; `observe.ts:5680-5700` | source-verified |
| Ledger / NAV | Residual via `sensorResidualCents` / `sensorCapitalCents` | `info-sensors.ts:272-284`; `scoring.ts:389-406` | source-verified |

## No-leak verification

- `stripTrialYearResult` computes `trueYieldA`/`trueYieldB` internally and returns only `meanYieldA`, `meanYieldB`, `difference`, `standardError`, `confidence80`, `plots` (`strip-trials.ts:463-532`). No hidden truth field is returned.
- `scoutingObservation` draws noisy values from the field's stand and returns `values` + `errorBand`/`precision`; no engine truth constant is echoed (`scouting.ts:200-249`).
- The day prompt (`providers/prompt.ts#buildDayPrompt:511`) renders the observation only; there is no sensor-specific truth payload. `info.sensorCoverage` exposes only published catalog multipliers, never a realized draw.
- `sensorNoiseMultiplier` reads the published `noiseMultiplier` on the installed record, not the seeded noise draw or `trueYield`.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Single monitor multiplier = 0.6; product floor 0.15 | source-verified | `info-sensors.ts:203-220` |
| Strip-trial plot error = 0.08 × multiplier → 0.048 | source-verified | `strip-trials.ts:465` |
| Trial mean/CI are noisy from per-plot draws, never truth | source-verified | `strip-trials.ts:441-532` |
| No harvest/yield observation consumes the monitor | source-verified | grep of `sensor` in `crop-completion*.ts`, `observe-views.ts` returns none |
| `sensorKindsForFocus('moisture')` includes `field_sensor` but the visit path does not | source-verified | `info-sensors.ts:227-229` vs `info-economy.ts:764-765` |
| `sensorResidualCents('yield_monitor')` = 42,000¢ | source-verified | `info-sensors.ts:278,283` |

## Findings in this stage

- **YM-01 (High):** advertised per-pass yield observations absent.
- **YM-02 (Medium):** moisture-focus authority disagreement.
- **YM-12 (Low):** expired sensors visible in observation `sensorCoverage`.

## Stage verdict

**Partially functional (source-verified).** The noise pricing and no-leak property hold for every observation that consumes the monitor, but the primary advertised capability — per-pass yield observation — is not implemented.
