# Stage 6 — Observation

Purpose: check risk/discount signals surface in time to change the sale decision. **Verdict: partial**

## Design intent

`lat.md/tool-domains.md#Schema fallbacks`:47.

## Source verification

- `foundation.ts:518-533` duplicates `observe-views.ts:1972,1980,1990` projections `[source-verified]`.

## What works

A forward pickup-risk field exists in `get_herd_status`.

## What is broken or missing for an AI agent

Other duplicated fields can mislead a native caller.

## How to fix

See F1.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Partial** against current source: Pickup risk surfaces, but duplicate projections disagree on other herd fields (F1). Governing symbols re-verified in `src/`: `procedureAdjustedSaleCents`, `MOVEMENT_RECORD_CAP`. Leading caveat: [Medium] herd-status projections still disagree with observation and there is no pre-emptive reschedule action.
