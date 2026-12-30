# 02 — Fidelity

**Stage goal (prompt §3.2):** each asset tightens only the band it covers and
never discloses hidden truth.

**Audit header:** seed `farmer-bench-110-audit` (declared, not executed) ·
ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks.
No dispatcher probe was run.

**Stage verdict: PASS for fidelity scoping and truth concealment** (the
economic payoff is a separate stage-5 defect, F110-01).

## Evidence matrix

| Gate | Claim | Evidence class | Source |
| --- | --- | --- | --- |
| Effective | `sensorNoiseMultiplier` applies only active sensors, only the requested sensor `kinds`, only the matching `fieldId` (farm-wide `fieldId === null` matches all); per `sensorId:fieldId` de-duplicated; closed to 0.15–1. | source-verified | `src/farmbench/engine/info-sensors.ts:203-222`; focus routing at `:224-235`; weather/market routing at `:252,260` |
| Effective | `subscriptionNoiseMultiplier` applies only active subscriptions and (when `kinds` given) only matching kinds; closed to 0.15–1. | source-verified | `src/farmbench/engine/info-subscriptions.ts:162-173` |
| Effective | Source-scoped subscription fidelity is granted only when the subscription's `coveredSourceIds` matches the advice source, and only for matching source kinds (`coveredNoiseMultiplier`); an uncovered source gets 1. | source-verified | `src/farmbench/engine/info-subscriptions.ts:228-275`; scouting focus routing at `:211-226` |
| Effective | `adviceQualityMultiplier` is the source's published accuracy/bias/conflict quality, then multiplied into the read. | source-verified | `src/farmbench/engine/info-network.ts:549-566` |
| Effective | `get_advice` composes sensor × subscription × source quality × owner knowledge into `fidelityMultiplier` (min 0.15, max 1); the multiplier scales the *noise draw* and the *published errorBand* only — `truth` is never returned. | source-verified | `src/farmbench/tools/registry/info-advice.ts:577-607,631-651`; `src/farmbench/engine/info-network.ts:405-475` |
| Never truth | `AdviceObservation` is `{sourceId, kind, value, errorBand, accuracy, bias, conflictOfInterest}`; header explicitly says "never the hidden truth or the noise draw", and `errorBand` is a rounded scale from published parameters. | source-verified | `src/farmbench/engine/info-network.ts:405-475` |
| Never truth | `adviceObservation` also keeps the published band discrete/coarse (`Math.ceil(bound * 4) / 4`), never the realized error. | source-verified | `src/farmbench/engine/info-network.ts:461-470` |
| Effective | `get_weather_forecast` returns a premium, finely-banded forecast only when `weather_premium` is active; otherwise returns coarse bands with `enablingTool: 'subscribe'`. | source-verified | `src/farmbench/tools/registry/observe.ts:660-695` |
| Effective | Scouting observations use `scoutingSensorMultiplier` × `scoutingSubscriptionMultiplier`; strip-trial precision uses `sensorNoiseMultiplier(['field_sensor'])` × `subscriptionNoiseMultiplier(['agronomy'])`. | source-verified | `src/farmbench/tools/registry/info-economy.ts:1060-1072`; `src/farmbench/engine/info-sensors.ts:237-250`; `src/farmbench/engine/info-subscriptions.ts:211-226` |
| Never truth | Sensors/subscriptions mutate `info.sensors` / `subscriptionRecords` and multipliers only; no crop, weather or market truth field is written by any of these helpers. | source-verified | `src/farmbench/engine/info-sensors.ts`, `src/farmbench/engine/info-subscriptions.ts` (helpers read `state` acyclic) |

## Complete trace

| Field | `sensorNoiseMultiplier` path | `subscriptionNoiseMultiplier` path | `adviceQualityMultiplier` path |
| --- | --- | --- | --- |
| Public tool / action | `get_advice`, `scout_field_visit`, `get_weather_forecast`, `run_strip_trial`, irrigation checks | `get_advice`, `scout_field_visit`, `run_strip_trial`, `get_weather_forecast` | `get_advice` |
| Registration / availability | all phase `*`, no state predicate (see stage 1) | same | `get_advice` in `infoAdviceToolEntries` (order 54, `info-advice.ts:267-271`) |
| Handler | `info-advice.ts:579` → `weatherSensorMultiplier` or `marketSensorMultiplier`; `info-economy.ts:760,1063` → `sensorNoiseMultiplier` | `info-advice.ts:583` → `adviceSubscriptionMultiplier`; `info-economy.ts:760,1069` → `subscriptionNoiseMultiplier` | `info-advice.ts:598` inside the fidelity product |
| Engine mutation | none — pure calculation from `info.sensors` + clock | none — pure calculation from `info.subscriptionRecords` + clock | none — published-source lookup |
| Scheduler / Night caller | `advanceAdviceNight` delivers the already-noised read (`market-advice.ts:394`) | same | same |
| Persisted state & invariants | `info.sensors`; active/expired derived from `installedAt` + `lifetimeDays`; no truth fields | `info.subscriptionRecords`; `infoNotExpired`; no truth fields | `info.adviceReads`; invariant validates `value`/`errorBand`/dates |
| Observation / alert | observation `info.sensorCoverage`; `get_sensors` lists active/expired sensors and residual cost | observation `info.subscriptionNoise`; `get_subscriptions` lists active records and multipliers; stale-advice alerts have `enablingTool: 'get_advice'` | `errorBand` in `get_advice` / signal |
| Ledger / NAV settlement | purchase posted once (stage 1), sensor residual in `computeNav` | purchase posted once (stage 1); prepaid expense is not an asset | none |
| Exact source symbol | `sensorNoiseMultiplier`, `publishedSensorNoiseMultiplier`, `sensorKindsForFocus`, `weatherSensorMultiplier`, `marketSensorMultiplier` | `subscriptionNoiseMultiplier`, `coveredNoiseMultiplier`, `adviceSubscriptionMultiplier`, `scoutingSubscriptionMultiplier` | `adviceQualityMultiplier`, `adviceObservation` |
| Evidence class | source-verified | source-verified | source-verified |

## Truth-concealment check

- Advice value is a *published* observation (`truth * (1 + bias) + noise *
  spread * |noiseScale|`) that leaks neither `truth` nor the `noise` draw.
- Price forecasts/calibration in `get_forecast_calibration` publish `actual`
  **only after the target day passes** (`forecastCalibrationReport`,
  `src/farmbench/engine/marketing-plan.ts:487-508`), which is a realised
  observation, not a forward truth leak.
- No `get_advice` response field carries the underlying `truth` object. The
  "truthObservedAt" timestamp is metadata, not the value
  (`src/farmbench/tools/registry/info-advice.ts:305`).

## Residual issue (owned by stage 5)

Purchased fidelity *does* change the observation that decision handlers see: the
price-signal observation is consumed by `sell_spot`/contract rails and the
weather signal by the storm/frost gates. What it does **not** do is choose
sale *timing*, sold quantity, variety or input rate, nor is there a trial-CI
input consumer. That is the still-open High finding, tracked in
[findings-and-fixes.md](findings-and-fixes.md) and
[05-settlement.md](05-settlement.md).

