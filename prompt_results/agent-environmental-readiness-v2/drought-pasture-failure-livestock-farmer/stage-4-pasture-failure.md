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
