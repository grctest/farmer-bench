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

## Enhancement pass

Re-verified against current source (read-only; no runtime probe):

- F1: `AdviceRead.minTempC` is still `weather.forecast.point.tMinC` (`src/farmbench/tools/registry/info-advice.ts:621-623`), and weather/cold/frost truth is the same value (`:128-152`, `:522-524`). `adviceObservation` still computes `value = truth * (1 + bias) + noise * (1 - accuracy) * |truth|` (`src/farmbench/engine/info-network.ts:444-447`), so `|value - minTempC|` is the exact error. Confirmed Medium. Improved fix because the response also publishes `forecast.point` (`info-advice.ts:797`, `:187-211`) and the full read in `adviceReads` (`:405`).
- F2: `errorBand` is still the published-parameter bucket (`info-network.ts:451-460`) and still documented as not a bound (`:403`, `:410-411`, `:427`). Confirmed Low; fix valid as written.
- NEW-01: the observation infoView still omits sensors (`src/farmbench/engine/observe.ts:3025-3074`), while sensors are read in `info-value.ts:124` and tighten advice fidelity (`info-advice.ts:543-548`). New Low; this closes the dangling "F3" reference in stage 1.
- Supporting reads: `PUBLISHED_ADVICE_SOURCES` still contains only metadata (`engine/info-network.ts:54-135`); `adviceQualityMultiplier`/`adjustedRiskRate` still have live callers (`info-advice.ts:558-567`); pending requests still map to id/source/signal/due/cost/hours in observation (`observe.ts:3060-3072`), not `groundedValue`.

What could not be re-verified: whether a season of advice reads lets an agent exploit the reconstructed error, and any delivered-signal or settlement behavior at runtime. No dispatcher probe is authorized and bash was not used.

Queries/reads used: `read src/farmbench/tools/registry/info-advice.ts`; `read src/farmbench/engine/info-network.ts:380-509`; `read src/farmbench/engine/observe.ts:2980-3089`; `read src/farmbench/engine/market-advice.ts:340-420`; `grep 'minTempC' src/farmbench`; `grep 'groundedValue' src/farmbench`; `grep 'pendingAdviceRequests|weatherSignalRequests' src/farmbench`; `grep 'activeSensors|sensors:' src/farmbench`; `read lat.md/information-programs.md` (via grep).

Evidence-class summary: source-verified 3 findings (2 original + 1 new), committed-artifact 0, runtime-probed 0, historical 0. Runtime not re-probed.
