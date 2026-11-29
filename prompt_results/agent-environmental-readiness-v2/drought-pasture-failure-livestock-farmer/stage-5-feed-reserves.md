# Stage 5 — Feed reserves

Purpose: check cover days and drought-driven mortality settle. **Verdict: mostly works**

## Design intent

`lat.md/nutrient-herd-detail.md#Reserves and mortality`:57.

## Source verification

- `livestock-reserves.ts:272,136,194` cover/daily mortality `[source-verified]`.
- `livestock-tick.ts` posts head losses `[source-verified]`.

## What works

Neglect causes real head loss and debt.

## What is broken or missing for an AI agent

No drought-attributed readout for the agent to learn from.

## How to fix

See F4.

## Evidence

All `[source-verified]`.
