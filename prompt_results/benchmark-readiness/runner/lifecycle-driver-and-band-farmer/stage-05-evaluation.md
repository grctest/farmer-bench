# Stage 05 — Evaluation

## What the docs promise

`lat.md/runner-scripts.md#Lifecycle drivers` says `evaluateDriverBands` evaluates every driver and returns per-band evidence, with `DriverBandEvaluation.bandsSource = 'provisional-interim'`.

## What the code does

`src/farmbench/runner/lifecycle-drivers.ts#evaluateDriverBands` buckets results by driver and builds checks only for:

- `survivalist-median-band` (standard tier only)
- `survivalist-bankruptcy-rate` (standard tier only)
- `greedy-stress-bankruptcy-rate` (stress tier only)
- `null-below-survivalist`
- `crops-only-terminal-band`
- `steward-beats-neglect`
- `cash-out-below-survivalist`

It **does not loop over `DRIVER_BANDS`**. `dairy_day_loop`, `cattle_year_loop`, `apiary_season_loop`, `risk_first_insurance`, `malting_contract_year`, `tenant_farmer`, `custom_hire_year`, `aquaculture_year`, `compound_disaster_year`, `heat_dome_response`, `nuisance_complaint`, `credit_response`, `flood_response`, `flood_neglect`, `protected_cultivation_year`, `scripted_farm_year`, `oracle_partial` and `noop_loop` do not receive a terminal-band check in this function. Even after repairing coverage, a driver could drift far outside `DRIVER_BANDS` and `evaluateDriverBands` would still return `pass: true` as long as one of the seven checks above passes.

Also, the currently shipped coverage failure prevents `evaluateDriverBands` from running at all (see stage 03).

## Verdict

**Broken.** This is the central gap: the published band table exists but the evaluation seam does not evaluate it for most drivers. "A band cannot be silently skipped" is false for 17 drivers.

## Fix

In `src/farmbench/runner/lifecycle-drivers.ts#evaluateDriverBands`, after the existing calibration/paired checks, iterate every `DRIVER_BANDS` entry that has at least one result in `byDriver` and push a `DriverBandCheck` using `driverWithinBand(band.driverId, opening, result.navCents)` with the observed ratio in `evidence`. Add a regression test that creates an in-band and an out-of-band result for a non-special driver (e.g. `dairy_day_loop`) and asserts the evaluation fails for the out-of-band case.
