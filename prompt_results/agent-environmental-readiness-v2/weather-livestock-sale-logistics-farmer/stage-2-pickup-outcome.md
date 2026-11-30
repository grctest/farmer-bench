# Stage 2 — Pickup outcome

Purpose: verify weather forces a miss. **Verdict: working**

## Design intent

`lat.md/events-markets.md#Events`:25; `lat.md/weather.md#Daily weather`:7.

## Source verification

- `livestock.ts:609-639` passes `precipMm`/`tMaxC` into `processorPickupOutcome` `[source-verified]`.
- `livestock-health.ts:292` resolves the outcome `[source-verified]`.

## What works

Bad weather genuinely forces misses with a reason.

## What is broken or missing for an AI agent

None at the mechanic level.

## How to fix

None required.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: Rain and heat actually drive missed pickups. Governing symbols re-verified in `src/`: `procedureAdjustedSaleCents`, `MOVEMENT_RECORD_CAP`. Leading caveat: [Medium] herd-status projections still disagree with observation and there is no pre-emptive reschedule action.
