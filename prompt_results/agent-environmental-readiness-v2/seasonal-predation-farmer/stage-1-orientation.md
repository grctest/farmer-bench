# Stage 1 — Orientation

Purpose: check the agent sees seasonal risk. **Verdict: partial**

## Design intent

`lat.md/livestock.md#Herds`:11; `lat.md/events-markets.md#Events`:25.

## Source verification

- `observe-views.ts:1980-1984` seasonal band `[source-verified]`.
- `livestock.ts:355-368` resolves event flags but observation omits them `[source-verified]`.

## What works

The seasonal band is forward-looking and seeded.

## What is broken or missing for an AI agent

Active raid/wildlife flags are invisible to the agent.

## How to fix

See F4.

## Evidence

All `[source-verified]`.
