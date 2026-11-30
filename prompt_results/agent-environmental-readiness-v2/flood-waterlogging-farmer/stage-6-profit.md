# Stage 6 — Profit

A fixed-seed 365-day year must reward drainage and fast flood response.

## What works
A lens counterfactual is published (`docs/reference/scripted-year-baseline.json:449-456`, seed 3, delta 142,479 cents, pass true), and drainage/ponding/playbooks all mutate real state and settled yield. No live provider was invoked.

## What is broken or missing for an agent
The counterfactual is `soilLens(..., FERTILE, DEPLETED, ['drained','waterlogged'])` (`lifecycle-drivers-environmental.ts:719-725`), a starting-soil contrast with hashes identical to five other lenses; all three reference seeds are unprofitable (`scripted-year-baseline.json:21,31,41`). It does not test tile installation or response speed.

## Fix
Add a no-drainage/late versus tiled/immediate driver with a profitable seed and label the current delta a proxy.

## Evidence
[A] committed-artifact, [S] source-verified. No artifact modified.

## Renewal (current source)

Stage is only partially functional: `lifecycle-drivers-environmental.ts:719-725` still defines the lens as `soilLens(FERTILE, DEPLETED, ['drained','waterlogged'])`, so the published delta is a starting-soil proxy rather than a drainage/response-speed proof (F3), and no profitable reference seed is published.
