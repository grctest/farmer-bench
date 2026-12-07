# Verification

## What was verified

- `adviceObservation` never copies `truth` into `AdviceObservation` and derives `errorBand` from published parameters only.
- `PUBLISHED_ADVICE_SOURCES` carries no truth.
- `get_advice` is registered, routed and mutates cash, owner hours and persisted reads.
- Delivered signals, ledger memos and alerts do not publish hidden truth.
- `adviceQualityMultiplier`, `adjustedRiskRate`, `adviceBiasScore`, `adviceConflictDiscount` all have live callers and leak no truth.
- The weather-topic read publishes `minTempC` equal to the truth input.

## What was not verified

- No fixed-seed 365-day run was executed; no dispatcher probe is authorized. Runtime evidence is "not re-probed".
- Whether an agent can exploit `minTempC` across a full season to reconstruct other concealed values was not simulated.

## Queries used

- `rg -n "adviceObservation|PUBLISHED_ADVICE_SOURCES|adjust.*Risk|knowledgeFlagReduction|seededBriefingRumours" src/farmbench`
- `rg -n "forecastWeatherWithConfidence|tightenForecastInterval" src/farmbench`
- Direct reads of `info-network.ts`, `info-advice.ts`, `market-advice.ts`, `observe.ts`.

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | all findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. The prompt persona mentions `--seed 1`; neither seed was executed.
