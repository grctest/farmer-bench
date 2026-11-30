# Stage 3 — Delays

Purpose: check delays and rescheduling settle. **Verdict: partial**

## Design intent

`lat.md/marketing-channels.md#Forward contracts and collections`:29.

## Source verification

- `livestock.ts:647-664` reschedules and cuts the receivable `[source-verified]`.

## What works

A missed pickup is rescheduled with a reduced amount.

## What is broken or missing for an AI agent

No agent-facing pre-emptive reschedule action.

## How to fix

See F2.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Partial** against current source: Misses force a +3-day reschedule, but only after the fact (F2). Governing symbols re-verified in `src/`: `procedureAdjustedSaleCents`, `MOVEMENT_RECORD_CAP`. Leading caveat: [Medium] herd-status projections still disagree with observation and there is no pre-emptive reschedule action.
