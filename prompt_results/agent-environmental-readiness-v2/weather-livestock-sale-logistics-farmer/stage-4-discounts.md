# Stage 4 — Discounts

Purpose: check weight/quality/delay discounts are real. **Verdict: working**

## Design intent

`lat.md/marketing-channels.md#Forward contracts and collections`:29.

## Source verification

- `livestock.ts:643-646` applies `1 - penaltyPct/100` `[source-verified]`.
- `livestock-health.ts:292-357` sets graded discounts `[source-verified]`.

## What works

The cost of a miss is settled, not cosmetic.

## What is broken or missing for an AI agent

None.

## How to fix

None required.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: Missed pickups cut the receivable by a graded penalty. Governing symbols re-verified in `src/`: `procedureAdjustedSaleCents`, `MOVEMENT_RECORD_CAP`. Leading caveat: [Medium] herd-status projections still disagree with observation and there is no pre-emptive reschedule action.
