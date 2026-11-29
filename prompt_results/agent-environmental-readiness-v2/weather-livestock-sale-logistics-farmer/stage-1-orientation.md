# Stage 1 — Orientation

Purpose: check the agent sees pickup risk ahead. **Verdict: working**

## Design intent

`lat.md/marketing-channels.md#Forward contracts and collections`:29; `lat.md/weather.md#Forecasts`:13.

## Source verification

- `foundation.ts:243-262` forward `processorPickupRisk` `[source-verified]`.
- `observe.ts:969` publishes it; prior historical-band finding fixed `[source-verified]`.

## What works

Risk is forward-looking, not historical.

## What is broken or missing for an AI agent

No pre-emptive reschedule tool to act on it (F2).

## How to fix

See F2.

## Evidence

All `[source-verified]`.
