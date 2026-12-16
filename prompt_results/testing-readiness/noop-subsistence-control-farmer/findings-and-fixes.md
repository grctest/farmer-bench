# Findings and fixes - no-op / subsistence control farmer

## 1. LOW - The no-op band allows a positive terminal multiple, so it is not a score floor

- Evidence: `src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS` for `noop_loop`/`null` is 0.5-1.5 terminal-NAV ratio, `basis: 'provisional-interim'` (297-308); `driverWithinBand` accepts any ratio in that range (442-455).
- Impact: a do-nothing farm ending at 1.2x opening NAV would pass, even though it performed no work. If that happens, an unworked value credit (revaluation, erroneous opening basis) is hidden behind a wide band.
- Fix: split the band by basis and tighten the holding upper bound to <= 1.0 (or require terminal <= opening for a no-action control), leaving the forced basis as the downside guard. Record the measured seed-1 ratio when a Bun runtime is available.
- Positive regression: a no-op year with unchanged assets reports ratio <= 1.0.
- Negative regression: a scripted active year is still allowed above 1.0.

## 2. INFO - Golden canary covers only 24 ticks

- Evidence: `lat.md/testing.md#Golden runs` - the 1,460-tick shards were removed because a full-year realism replay is impractically slow; long-horizon drift rests on nightly double-runs, property suites and the reference-year artifact.
- Impact: a no-op regression after tick 24 is not caught by the golden canary alone.
- Fix: none required; keep the reference-year check in the release chain (it is there) and do not treat the 24-tick canary as full-year coverage.

## 3. INFO - Upkeep deferral age resets at the year boundary

- Evidence: `src/farmbench/engine/upkeep.ts#upkeepTimeWeightedDebtPoints` uses day-of-year only; see the multi-year continuity findings for detail.
- Impact on a multi-year no-op: upkeep debt is under-accrued after rollover.

## Checks that held

- The no-op driver validates a positive year count, requests exactly `years * 1460` steps and stops early on bankruptcy.
- `runTick` enforces the canonical system set/order and checks invariants; Night close validates fully.
- A bankrupt run is frozen (`endPhase` returns unchanged) and `scoreFarmRun` keeps bankruptcy authoritative over a caller outcome.
- Both NAV bases are always returned and reconciled.
- Idle observation carries `crewHint` and bounded opportunities.
- Night obligations settle once through persisted once keys.
