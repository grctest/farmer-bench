# Stage 7 — Profit

Question: does a fixed-seed year make drainage repairs consequential?

## What works

- **source-verified** the loop is priced end to end: a blowout cuts drainage, drainage cuts yield via waterlogging/trafficability, repair costs cash and restores capacity, and sediment debits the soil. On a fixed seed with a storm, this is a real NAV and cash difference.
- **source-verified** the repair order consumes real machine/operator capacity, so there is an opportunity cost beyond cash.

## Gaps

- **committed-artifact** the prompt notes a 1-day fertility proxy; **source-verified** no lens
  in `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` pairs
  "repair promptly" vs "leave blown". The payoff of repairing is not demonstrated.
- Blowout is probabilistic, so a lens would need to arm it; a fixed seed may not produce one.
- The waterway degradation is permanent, so part of the loss is unrecoverable by any repair; the profit comparison is therefore asymmetric in a way the agent cannot see.

## Fix

- Add a `tile_repaired`/`tile_blown` lens with an armed storm, a multi-day horizon and a NAV
  metric; publish drainage coefficient, yield and repair cash deltas.
