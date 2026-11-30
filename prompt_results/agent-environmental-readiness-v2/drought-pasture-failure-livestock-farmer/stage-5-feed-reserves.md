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

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works-with-caveat** against current source: Cover days and mortality settle, but losses are not attributed in observation (F4). Governing symbols re-verified in `src/`: `DROUGHT_DEARTH_SEVERITY`, `WELFARE_MINIMUM_STANDARD`. Leading caveat: [Medium] `get_herd_status` still uses regime-only drought and the water-shortfall notice ignores the 1.5x multiplier.
