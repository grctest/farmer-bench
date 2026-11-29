# Stage 6 — Forage disaster aid

Purpose: check disaster-aid eligibility and payout settlement. **Verdict: mostly works**

## Design intent

`lat.md/compliance-trade.md#Compliance filings`:9.

## Source verification

- `disaster-aid.ts:12` `FORAGE_DISASTER_EVENTS`; `:147` `evaluateDisasterAid` `[source-verified]`.
- `tools/registry/disaster-aid.ts` settled claim with enabling tools `[source-verified]`.
- `tools/registry/disaster-aid.ts:157-162` generic validation error `[source-verified]`.

## What works

Aid pays out and is settled with prerequisites.

## What is broken or missing for an AI agent

Field-level validation detail is lost.

## How to fix

See F3.

## Evidence

All `[source-verified]`.
