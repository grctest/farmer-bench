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

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Partial** against current source: The 1.5x multiplier is applied to sufficiency but not to the shortfall notice (F2). Governing symbols re-verified in `src/`: `DROUGHT_DEARTH_SEVERITY`, `WELFARE_MINIMUM_STANDARD`. Leading caveat: [Medium] `get_herd_status` still uses regime-only drought and the water-shortfall notice ignores the 1.5x multiplier.
