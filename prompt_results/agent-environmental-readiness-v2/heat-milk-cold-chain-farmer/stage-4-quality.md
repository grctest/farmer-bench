# Stage 4 — Quality

Purpose: check warmed/dumped milk is scored coherently. **Verdict: mostly works**

## Design intent

`lat.md/enterprise-economics.md` (revenue/quality); `lat.md/livestock.md#Dairy and processing`:65.

## Source verification

- `dairy-operations.ts:432` `milkGrade`; `:397-413` `milkSpoilageShare` `[source-verified]`.
- `registry-livestock-sales.ts:988-1026` applies dump and spoilage multipliers `[source-verified]`.

## What works

Both graded loss paths are real and priced.

## What is broken or missing for an AI agent

Docs can conflate component grade with heat loss.

## How to fix

See F5.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works-with-caveat** against current source: Quality is graded, but the grade/spoilage/dump split is undocumented (F5). Governing symbols re-verified in `src/`: `headWeightedTankTempC`, `WELFARE_MINIMUM_STANDARD`. Leading caveat: [Medium] `headWeightedTankTempC` has no live caller yet, so the status dump share is still binary and no action ends a cooler failure.
