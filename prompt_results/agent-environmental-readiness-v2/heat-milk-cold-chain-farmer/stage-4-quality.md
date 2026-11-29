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
