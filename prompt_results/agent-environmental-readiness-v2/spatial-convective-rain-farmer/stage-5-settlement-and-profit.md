# Stage 5 — Settlement and profit

A fixed-seed 365-day year must reward spatial diversification rather than treating correlation as cosmetic.

## What works
A lens counterfactual is published (`docs/reference/scripted-year-baseline.json:853-860`, seed 3, delta 142,479 cents, pass true), and the calibrated decay is genuinely wired into standard field-level weather. No live provider was invoked.

## What is broken or missing for an agent
The counterfactual is `soilLens(..., FERTILE, DEPLETED, ['even-rain','convective-patch'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1011+`), identical in hash/delta to five other lenses; all three reference seeds are unprofitable (`scripted-year-baseline.json:21,31,41`). Because the grid path ignores decay and the geometry is unobservable, the published delta cannot prove diversification paid.

## Fix
Run a concentrated-versus-dispersed driver with soil held constant, wire grid decay, and publish a profitable seed.

## Evidence
[A] committed-artifact, [S] source-verified. No artifact modified.

## Renewal (current source)

Stage is only partially functional: `lifecycle-drivers-environmental.ts:1011+` still defines the lens as a `soilLens(FERTILE, DEPLETED, ...)`, so the published delta is a generic soil proxy rather than a diversification proof (F3), and no profitable reference seed is published.
