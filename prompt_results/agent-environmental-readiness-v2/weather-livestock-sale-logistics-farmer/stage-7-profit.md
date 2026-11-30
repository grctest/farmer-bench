# Stage 7 — Profit

Purpose: check profit consequences are real. **Verdict: working**

## Design intent

Counterfactual lens present `[committed-artifact]`.

## Source verification

- `lifecycle-drivers-environmental.ts:997` lens `weather-livestock-sale-logistics-farmer` `[source-verified]`.
- `docs/reference/scripted-year-baseline.json` contains the lens `[committed-artifact]`.

## What works

Receivable cuts settle to cash.

## What is broken or missing for an AI agent

F2/F1 are usability gaps, not profit gaps.

## How to fix

See F1 and F2.

## Evidence

`[source-verified]` + `[committed-artifact]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: A fixed-seed year rewards timing sales around weather and punishes misses. Governing symbols re-verified in `src/`: `procedureAdjustedSaleCents`, `MOVEMENT_RECORD_CAP`. Leading caveat: [Medium] herd-status projections still disagree with observation and there is no pre-emptive reschedule action.
