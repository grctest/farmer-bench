# Stage 8 - Evidence and settlement

Verdict: **partial**. Price-forecast scoring has test coverage, but the fixed-seed
365-day evidence run was **not re-probed** and the two correctness gaps are untested.

## What the stage promises

A fixed-seed 365-day year should show forecast skill actually scored, or the mechanic is cosmetic.

## What the source and tests show

- Price forecasts are scored: `tests/unit/w3-insurance.test.ts:49-100`
  ("wave 3 price-forecast scoring") and
  `tests/unit/tools/information-economy.test.ts:361-409` ("price forecasts wait
  for a recorded close before verification") exercise submission and scoring.
- Interval coverage across variables: `tests/unit/engine/enh-slice-23.test.ts:261`
  ("legacy interval coverage ignores price forecasts").
- Calibration aggregation: `tests/unit/engine/enh-slice-07.test.ts:84-120`.
- No test passes a climate regime into either the forecast producer or the
  calibration truth, and no test resolves a `state.forecasts` record.

## What is missing for an AI agent

- The 365-day evidence run: **not re-probed** (batch rule).
- A regression test that a forecast generated under a non-neutral regime is
  scored against the same regime (FC-01).
- A resolver (and test) for persisted forecast outcomes (FC-02).
- A test that a same-day target is refused or flagged (FC-03).

Runtime: **not re-probed**.
