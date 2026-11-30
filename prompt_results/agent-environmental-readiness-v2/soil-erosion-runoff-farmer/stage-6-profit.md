# Stage 6 — Profit

A fixed-seed 365-day year must make erosion and runoff costly.

## What works
A lens counterfactual is published (`docs/reference/scripted-year-baseline.json:431-438`, seed 3, delta 142,479 cents, pass true). Erosion and runoff really mutate soil and nutrient pools and settled yield, so the externality is not cosmetic.

## What is broken or missing for an agent
The counterfactual is `soilLens(..., FERTILE, DEPLETED, ['conserved','eroded'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:705-711`), a generic starting-soil contrast with hashes identical to five other lenses; all three reference seeds are unprofitable (`scripted-year-baseline.json:21,31,41`). There is no conservation-tillage versus conventional-year proof. See `findings-and-fixes.md#F4`.

## Fix
Run a tillage/residue-driven counterfactual at fixed slope, publish a profitable seed and label the generic delta a proxy.

## Evidence
[A] committed-artifact, [S] source-verified. No provider invoked.

## Renewal (current source)

Stage is only partially functional: `lifecycle-drivers-environmental.ts:706-711` still defines the lens as `soilLens(FERTILE, DEPLETED, ['conserved','eroded'])`, so the published delta is a starting-soil proxy rather than a tillage/residue experiment (finding F1), and no profitable reference seed is published.
