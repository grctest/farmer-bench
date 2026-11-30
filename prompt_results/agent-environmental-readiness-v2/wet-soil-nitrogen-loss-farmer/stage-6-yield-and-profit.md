# Stage 6 — Yield and profit

A fixed-seed 365-day year must reward keeping N out of loss pathways.

## What works
N sufficiency gates growth, harvest export is capped by the available soil pool, and settled yield uses cumulative quality (`src/farmbench/engine/yield.ts`, `lat.md/crops.md#Yield and harvest`). A lens counterfactual is published (`docs/reference/scripted-year-baseline.json:440-447`, seed 3, delta 142,479 cents, pass true).

## What is broken or missing for an agent
The counterfactual changes starting nitrate/ammonium (`lifecycle-drivers-environmental.ts:712-718`) rather than contrasting retained versus lost applications on a saturated spring; all three reference seeds are unprofitable (`scripted-year-baseline.json:21,31,41`). Because retention and leaching are not exposed at settlement, the agent cannot prove the loss pathway paid.

## Fix
Add a retained-vs-unretained driver at fixed weather, publish a profitable seed, and surface the process ledger (`findings-and-fixes.md#F6`).

## Evidence
[A] committed-artifact, [S] source-verified. No provider invoked; no artifact modified.

## Renewal (current source)

Stage is only partially functional: `lifecycle-drivers-environmental.ts:713-718` still varies starting N pools via `soilLens`, so the published delta is a starting-pool sensitivity rather than retained-vs-lost N proof (finding F2), and all reference seeds are unprofitable.
