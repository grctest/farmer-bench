# 08 — Evidence and settlement: does a fixed-seed 365-day year show forecast skill actually scored?

Lens: after a full season on `--seed 1`, is forecast skill a real, state-derived measurement or
a cosmetic field?

**Result: the scoring is real and state-derived, not cosmetic. On seed 1 the season runs to day
327 before passive bankruptcy, all four forecasts are scored, and the report persists to the end.
Forecast skill is an observation-only surface and is not part of the NAV settlement score.**

## Scenario run (runtime-probed, seed 1)

Probe: `probes/probe-full-year.seed1.ts`; output `probes/probe-full-year.seed1.out`.

- Created a run with `seed: '1'` and submitted four forecasts on day 1:
  - `tMaxC` day 3 (`12`, `[0, 30]`)
  - `price corn` day 3 (`500`, `[400, 600]`)
  - `rainProbability` day 30 (`50`, `[0, 100]`)
  - `price soybean` day 200 (`1100`, `[800, 1400]`)
- Advanced in 30-day `end_phase { wake_in_days: 30, interrupt: "none" }` chunks through the public
  dispatcher (the same phase advance and night market close as daily play), reading
  `get_forecast_calibration` after each chunk.

### Observed timeline (abridged)

| Day | verified | pending | Coverage | Notes |
|---|---|---|---|---|
| 1 | 0 | 4 | null | after submission |
| 31 | 3 | 1 | 1.0 | tMaxC 0.8 MAE, corn price 39 MAE, rain Brier 0.25; soybean day 200 pending |
| 211 | 4 | 0 | 1.0 | soybean price verified (14 MAE); all scored |
| 327 | 4 | 0 | 1.0 | season stops: `sleepCode: "BANKRUPT"` (passive farm) |

Final calibration (day 327, `final.calibration`):

```json
{
  "submissions": 4,
  "verified": 4,
  "pending": 0,
  "byVariable": {
    "tMaxC":          {"verified": 1, "meanAbsoluteError": 0.8},
    "price":          {"verified": 2, "meanAbsoluteError": 26.5, "rootMeanSquaredError": 29.3, "bias": 26.5},
    "rainProbability":{"verified": 1, "meanAbsoluteError": 50, "brierScore": 0.25}
  },
  "mixedUnits": true,
  "errors": [
    {"variable": "tMaxC", "targetDay": 3, "forecast": 12, "actual": 12.8},
    {"variable": "price", "targetDay": 3, "forecast": 500, "actual": 461},
    {"variable": "rainProbability", "targetDay": 30, "forecast": 50, "actual": 0, "brierScore": 0.25},
    {"variable": "price", "targetDay": 200, "forecast": 1100, "actual": 1086}
  ]
}
```

- `market.closeHistory` held 326 records (one per simulated day up to 326), which is the sole
  price truth.
- `get_value_of_information.forecastCalibration` mirrored the same four verified records, so the
  report is computed from state, not cached.
- The 200-day lead price forecast was scored once day 201 passed (verified 4 by day 211 and
  unchanged through day 327).

## Where the scoring lives

- Weather truth: `weatherForRunDay({seed, climate, yearIndex, day})`
  (`src/farmbench/engine/marketing-plan.ts:492-505`).
- Price truth: `market.closeHistory` via `cachedPriceResolver(state.market?.closeHistory)`
  (`marketing-plan.ts:128-150`), written by `recordMarketClose` in the night market system
  (`src/farmbench/engine/market-system.ts:533`, `market-rhythm.ts:265`).
- `calibration` recomputes on each read.

## Settlement interaction

- `scoreFarmRun` (`src/farmbench/engine/scoring.ts:1408`) and `FarmScoreBreakdown` contain no
  forecast field; forecast submissions do not alter NAV, cash or grades. This matches
  `lat.md/marketing-channels.md#Marketing plans` ("Plans are intent records, not settlement
  authority") and the `submit_forecast` description ("never change farm physics").
- The forecast-skill number is an observation surface readable through `get_forecast_calibration`
  or `get_value_of_information`. An agent that never calls either gets no settlement-time skill
  report — there is no scorer-side forecast field.

## Caveat from F-01

The weather submission's realized error (0.8 °C on seed 1 day 3, where the forecast was 12 and
the drought truth 12.8) is a single lucky draw; across 41 sampled days the regional forecast is
~-2.1 °C biased and covers the realized regime truth only ~17% of the time
(`probes/probe-coverage-basis.seed1.out`, `02-weather-interval.md`). Price forecasts are
unaffected because they score against recorded market closes.

## Verdict for this stage

A full seeded season scores weather and price forecasts end-to-end and keeps the skill report in
state. The mechanic is not cosmetic; it is deliberately not part of the NAV score.
