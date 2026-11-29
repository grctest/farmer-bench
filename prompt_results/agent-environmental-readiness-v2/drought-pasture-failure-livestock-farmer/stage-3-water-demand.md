# Stage 3 — Water demand

Purpose: check drought demand consumes water reserves. **Verdict: partial**

## Design intent

`lat.md/land-water.md#Water operations`:87.

## Source verification

- `livestock-tick-helpers.ts:330` applies the 1.5x multiplier `[source-verified]`.
- `livestock-tick.ts:372` omits it in the notice gate `[source-verified]`.

## What works

Real sufficiency charges the higher demand.

## What is broken or missing for an AI agent

Warnings can be suppressed by the lower notice threshold.

## How to fix

See F2.

## Evidence

All `[source-verified]`.
