# Stage 5 — Wear

Question: is cold-season wear genuinely doubled rather than flat?

## Design intent

`lat.md/machinery-labor.md` states cold-season wear is doubled.

## What works (source-verified + runtime-probed)

- `machinery.ts#COLD_WEAR_MULTIPLIER = 2` (`:140`); `weatherWearMultiplier` (`:152-175`) applies 2.5 muddy / 1.6 frozen and ×1.5 when forced.
- **Runtime-probed:** frozen 1.6, muddy 2.5; fuel uplift muddy 0.15, frozen 0.05.

## What is broken / missing for an AI agent

- **F-04:** the live `createMachinerySystem` sets `wearFactor = freezing ? 2 : 0.5` (`machinery-system.ts:387`), so a frozen day wears machines **4×** a mild day, not 2×. No per-machine readout of the applied multiplier exists.

## How to fix

Publish `appliedWearMultiplier` and reconcile the mild-day baseline (0.5) with the advertised `COLD_WEAR_MULTIPLIER = 2` under one authority in `applyMachineWear`.
