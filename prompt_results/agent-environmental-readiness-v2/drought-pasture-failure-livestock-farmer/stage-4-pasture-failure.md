# Stage 4 — Pasture failure

Purpose: verify withering pasture is real. **Verdict: working**

## Design intent

`lat.md/land-water.md#Water operations`:87.

## Source verification

- `grazing.ts:133` `isPastureGrowingSeason`; `:151` `paddockGrowthKgHa` `[source-verified]`.
- `grazing.ts:111,172` `droughtForageFactor` discount `[source-verified]`.

## What works

Feed supply genuinely falls under drought.

## What is broken or missing for an AI agent

None at the mechanic level.

## How to fix

None required.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: Growing season and paddock growth are live and drought-discounted. Governing symbols re-verified in `src/`: `DROUGHT_DEARTH_SEVERITY`, `WELFARE_MINIMUM_STANDARD`. Leading caveat: [Medium] `get_herd_status` still uses regime-only drought and the water-shortfall notice ignores the 1.5x multiplier.
