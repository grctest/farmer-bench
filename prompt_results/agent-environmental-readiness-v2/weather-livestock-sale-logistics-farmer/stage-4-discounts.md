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
