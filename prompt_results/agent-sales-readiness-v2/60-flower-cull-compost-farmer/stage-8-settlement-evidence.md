# Stage 8 - Settlement and evidence

- Status: **works for the no-mint side; no cull value flow exists to measure**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `market-channels.ts` sale and disposal branches, `manure-storage.ts#buildCompostPile`, `waste-system.ts`, `scoring.ts#computeNav`.

## What works

A fixed-seed year can grow, cut, store and sell sound flower lots, dispose refused lots at a posted cost, and donate only sound lots - so cull material never mints cash or standing. Compost from manure is a real feedstock-to-finished mass flow with a labour cost. These are genuine cash/NAV effects.

## What is broken

No year-long evidence can show cull flowers becoming compost or a waste duty, because neither path accepts them. The cull channel cannot settle, so the "route cull to compost or waste duties" loop is absent rather than cosmetic.

## Fix

Stages 3-5; then a fixed-seed run could show the cull lot debited into a windrow and a duty charged when it is not.
