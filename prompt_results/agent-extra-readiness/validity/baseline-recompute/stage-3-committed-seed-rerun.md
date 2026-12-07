# Stage 3 — Committed-seed rerun

Does a rerun actually reproduce the baseline run?

## Trace

- `evaluateRecomputedBaselineReleaseGate` defaults `days` to 365 (`src/farmbench/validity/baselines.ts:252`) and, for each `null`/`cash_out` baseline, calls `runLifecycleDriver(driverId, seed, days)` (`baselines.ts:260-264`).
- It then recomputes every heuristic NAV in the seed set via `runLifecycleDriver('survivalist', seed, days)` unless a caller override is supplied (`baselines.ts:294-333`).
- The release path uses the committed input and no override, so both operator and heuristic baselines are genuinely re-executed from their committed seeds.

## Assessment

The rerun is real, not a re-read of supplied evidence. This is the core of the lens and it holds.
One caveat: `days` is overridable, so a caller could validate on a horizon other than the committed one (BASE-04).

## Gate

Executed and effective. Evidence class: source-verified.
