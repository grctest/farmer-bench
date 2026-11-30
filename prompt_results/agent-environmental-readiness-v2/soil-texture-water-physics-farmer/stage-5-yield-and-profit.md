# Stage 5 — Yield and profit

A fixed-seed 365-day year must make texture-driven water physics consequential.

## What works
A lens counterfactual is published (`docs/reference/scripted-year-baseline.json:458-465`, seed 3, delta 142,479 cents, pass true). Texture genuinely sets capacity, wilting point and conductivity in the model.

## What is broken or missing for an agent
`soilLens(..., FERTILE, DEPLETED, ['loam','compacted-clay'])` (`lifecycle-drivers-environmental.ts:726-732`) is a generic soil-fertility contrast with hashes identical to five other lenses; all three reference seeds are unprofitable (`scripted-year-baseline.json:21,31,41`). With F1 unresolved, any texture effect on profit is mostly the class ceiling, not water physics.

## Fix
After wiring `hours`, run a sand-versus-clay driver at constant class and publish a profitable seed.

## Evidence
[A] committed-artifact, [S] source-verified. No artifact modified.

## Renewal (current source)

Stage is only partially functional: `lifecycle-drivers-environmental.ts:727-732` still defines the lens as `soilLens(FERTILE, DEPLETED, ['loam','compacted-clay'])`, a generic fertility/starting-soil proxy rather than a physics-only contrast (F2), and no profitable reference seed is published.
