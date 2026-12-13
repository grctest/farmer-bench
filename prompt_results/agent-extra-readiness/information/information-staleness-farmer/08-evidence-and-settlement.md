# Stage 8 - Evidence and settlement

Verdict: **partial**. Source evidence is complete, but the fixed-seed 365-day run was **not re-probed** in this batch.

## What the stage promises

A fixed-seed 365-day year should show pre-expiry flagging protecting decisions,
or the mechanic is cosmetic.

## What the source predicts for a seed-1 year

- Advice bought on day D expires after D+3 and warns from D+1
  (info-advice.ts:71; info-state.ts:255); an expired read is refused at the sale
  gate and re-buyable with `get_advice`.
- Imagery bought on day D expires after the product revisit (7/14 days) and
  warns from 2 days before (imagery.ts:24-49, 84).
- Every 12 imagery orders the refresh path dies (ST-01), so a season-long
  imagery habit cannot be sustained.

## Existing test evidence

- `tests/unit/tools/information-economy.test.ts` covers the info tools.
- `tests/unit/entity-readiness/contractors-paid-weather-service.test.ts` covers
  the advice band.
- No test was found for imagery order pruning or the cap, nor for the
  post-expiry advice alert split.

## What is missing for an AI agent

- The 365-day evidence run: **not re-probed** (batch rule).
- A regression test that a thirteenth imagery order is accepted after expired
  ones are retired (ST-01).

Runtime: **not re-probed**.
