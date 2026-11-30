# Stage 7 — Profit

A fixed-seed 365-day year must make the calibrated rainfall regime consequential.

## What works
A lens counterfactual is published: `docs/reference/scripted-year-baseline.json:422-429` (seed 3, NAV delta 142,479 cents, pass true). The calibration tables are real and consumed by the live generator (`calibrated-weather.ts:18-232`, `weather.ts:322-356`). No live provider was invoked.

## What is broken or missing for an agent
The counterfactual is `soilLens(..., FERTILE, DEPLETED, ['wet-regime','dry-regime'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:698-704`) — a soil-fertility contrast carrying the same hashes/delta as five other lenses, not a regime experiment. All published reference seeds are unprofitable (`scripted-year-baseline.json:21,31,41`), so there is no profitable-year proof. See `findings-and-fixes.md#F4`.

## Fix
Hold soil constant and vary only regime/anchor gap; publish a profitable seed and label the existing delta a generic proxy.

## Evidence
[A] committed-artifact, [S] source-verified.

## Renewal (current source)

Stage is only partially functional: `lifecycle-drivers-environmental.ts:699-704` still defines the lens as `soilLens(FERTILE, DEPLETED, ['wet-regime','dry-regime'])`, so the published delta is a soil proxy rather than a regime contrast (finding F3), and no profitable reference seed is published.
