# 05 — Submission: can an agent submit and score a price forecast from the public tool surface under `--seed 1`?

Lens: `submit_forecast` must be reachable, persist state, and a price forecast must actually be
scored once the target day closes.

**Result: yes. Submission is live, validated, persisted and scored. Two minor data-shape defects.**

## Live path

- Tool registration: `src/farmbench/tools/registry/info-economy.ts:1272` (`submit_forecast`,
  order 84, phase `*`).
- Handler reads `variable` (`parseForecastVariable`, 5 values and aliases), `subjectId`/`cropId`,
  `targetDay`/`horizonDays`, `value`/`forecastValue`, optional `p10`/`p90`.
- Validation: `createForecastSubmission` (`engine/marketing-plan.ts:330-410`) rejects past
  targets, non-finite values, half intervals, unordered bounds, a value outside its interval,
  non-positive price intervals, a missing price subject, and out-of-range temperature,
  precipitation and rain probability.
- Persistence: appends to `state.extendedSystems.infoNetwork.forecastSubmissions` (bounded by
  `FORECAST_SUBMISSION_LIMIT`) and to `state.forecasts` (`toForecastRecordState`), so the
  horizon alerts and the observation's `v6.forecast` read the same record.
- Relief val: `submit_forecast` also triggers an immediate `forecastCalibrationReport` and
  coverage summary in its response.

## Seed-1 runtime evidence

`probes/probe-forecast-loop.seed1.out` and `probes/probe-price-scored.seed1.out`:

| Call | Result |
|---|---|
| `submit_forecast tMaxC` (day 3, 20, [10,30]) | `OK`, `FC-0-1-1` persisted |
| `submit_forecast price corn` (day 3, 500, [450,550]) | `OK`, `FC-0-1-2` persisted |
| `submit_forecast price not_a_crop` | `VALIDATION_ERROR` + 19-crop `allowed` list |
| `submit_forecast price corn p10=0` | `VALIDATION_ERROR` `price forecast interval must be positive` |
| `submit_forecast tMaxC` (target today) | `OK` (same day is not "past") |

Price scoring timing (`probe-price-scored.seed1.out`):

- Day 1: 3 submissions, 0 verified, `closeHistory` empty → pending.
- Day 2 morning: 1 verified (weather), price pending; `closeHistory` has day 1.
- Day 3 morning: price `FC-0-1-1` (target day 2) is verified with `actual: 458`, `MAE: 42`;
  `byVariable.price.verified: 1`; `intervalCoverage.verifiedIntervals: 2`.

A price forecast for day D is therefore scored at D+1 morning, after the D evening close is
written into `market.closeHistory` by the night market system
(`src/farmbench/engine/market-system.ts:533`, `recordMarketClose`). That matches the documented
"pending until the target day's market close is recorded".

## Defects

- **`pending` field in the `submit_forecast` response is wrong (Low, F-05).**
  `info-economy.ts:1421` returns `pending: submissions.length` (total submissions) rather than
  the pending count. The nested `calibration.pending` is correct. A caller reading the top-level
  field is misled after any forecast has verified. Fix: omit the top-level field or set
  `pending: verified.pending`.
- **Monotonic id can collide after pruning (`Low`, latent, F-10).** Ids are
  `FC-<year>-<day>-<submissions.length + 1>`. If the bounded list is pruned while continuing on
  the same day, the length can repeat an existing suffix. Fix: use a persisted monotonic counter
  or a timestamped/state-hash suffix.

## Verdict for this stage

Submission and price scoring work end-to-end on seed 1. The response's top-level `pending`
number is inaccurate.
