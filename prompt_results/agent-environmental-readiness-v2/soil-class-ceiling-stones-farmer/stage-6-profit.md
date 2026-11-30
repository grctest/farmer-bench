# Stage 6 — Profit

A fixed-seed 365-day year must make inherent grading consequential regardless of management.

## What works
A lens counterfactual is published (`docs/reference/scripted-year-baseline.json:467-473`, seed 3, delta 50,413 cents, pass true), and class/stone/lime factors all reach settled yield. No live provider was invoked.

## What is broken or missing for an agent
The counterfactual is `fieldLens(..., {stoneLoad:0,...FERTILE}, {stoneLoad:3,...DEPLETED}, ['clean','stony'])` (`lifecycle-drivers-environmental.ts:733-739`), so it mixes stone load with starting fertility and does not exercise class ceiling, wet compaction or stale lime. All three reference seeds are unprofitable (`scripted-year-baseline.json:21,31,41`). See `findings-and-fixes.md#F3`.

## Fix
Add class-ceiling and stale-lime arms at fixed soil fertility and publish a profitable seed.

## Evidence
[A] committed-artifact, [S] source-verified. No artifact modified.

## Renewal (current source)

Stage is only partially functional: `lifecycle-drivers-environmental.ts:733-739` still uses a `fieldLens` mixing stone load with starting fertility, so class ceiling and stale lime are untested in the published proof (F2), and no profitable reference seed exists.
