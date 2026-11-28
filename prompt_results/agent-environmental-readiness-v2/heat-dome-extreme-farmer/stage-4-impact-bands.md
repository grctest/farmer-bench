# Stage 4 — Impact bands

**Verdict: Notice-only for crops.**

## Design intent

`lat.md/events-markets#Markets and risks#Events` expects magnitude bands to map to real stress on development, flowering and yield.

## Traced caller chain

`cornPollinationLossPerDay [0.05,0.1]` (`calibrated-weather.ts:313-321`) vs `FLOWERING_HEAT_RULES` at `agronomy.ts:1319-1324`.

## What works (evidence)

- [source-verified] A calibrated severity midpoint helper exists (`calibrated-weather.ts:383-395`).

## What is broken or missing for an AI agent (evidence)

- [source-verified] `extremeSeverityMidpoint` has no production caller; agronomy uses separate flowering-heat rules, so the dome band never reaches crop stress.

## How to fix

- Wire the midpoint into the flowering-heat multiplier inside an active dome window without double-counting.
