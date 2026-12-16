# Stage 3 — Night tick boundary

Question: does the multi-phase Night settlement drive a hub check after its batched mutations?

## What works

- `src/farmbench/engine/facade.ts#endPhase` resolves `validate = run.validateAlways || clock.phase === 'night'` before ticking, so the Night close validates the state before and after the batched Night passes; `src/farmbench/engine/tick.ts#runTick` runs the systems then `assertStateInvariants(current)` when asked (source-verified).
- Night is where the finance composer, market settlement, consultation/advice delivery and infrastructure passes run, so the post-batch check covers them.

## What is broken or missing

- On morning/afternoon/evening ticks `validate` is false in the season cadence, so a corrupt intermediate state from a tick system is only caught at the next tool commit or Night. This is documented (`lat.md/simulation.md#Tick ordering`) but means the hub is not literally on every tick boundary (F1).

## Evidence

- Source-verified: `facade.ts` lines 330–345; `tick.ts` lines 100–125.
