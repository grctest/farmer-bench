# Stage 3 - Committed-seed rerun

Does a `--seed 1` rerun actually reproduce the baseline run?

## Trace

`evaluateRecomputedBaselineReleaseGate` (`src/farmbench/validity/baselines.ts:245-291`):

- `days = options.days ?? 365` (`:252`).
- For each `null`/`cash_out` baseline it calls `runLifecycleDriver(baseline.driverId, baseline.seed, days)` (`:260-264`) and compares the measured NAV, finalHash and outcome to the supplied row (`:265-277`).
- For each seed it calls `runLifecycleDriver('survivalist', seed, days)` (or an injected recompute) and records the measured NAV (`:294-332`).

The driver is deterministic by design (seed-addressed RNG; see `lat.md/design-decisions.md#Determinism first`), so the same seed/driver/days should reproduce byte-identical results.

## What works

- The rerun is real: it executes the shipped lifecycle drivers, not a copy of the supplied numbers.
- A mismatch is recorded with both supplied and recomputed values in the failure string (`:269-277`).
- An injected `recomputeSurvivalistNav` allows tests to avoid the expensive run while production uses the real driver (`:312-315`); `null` explicitly disables it and fails closed (`:308-311`).

## What is broken or missing for an agent

1. **The committed constant cannot reproduce a passing gate.** `COMMITTED_BASELINE_GATE_INPUT.survivalistNavBySeed['1'] = 15_075_711` is below the committed `cash_out` NAV 17_243_161 (`:110-133`), so the beatability check at `:226-230` fails even if the rerun reproduces both numbers exactly. If the rerun instead differs by more than the 1-cent tolerance, `recomputeHeuristicNavs` reports a heuristic mismatch and leaves the seed out of `verifiedNav`, which also fails. Either way, `--baseline committed` cannot pass.
2. **No runtime re-probe was performed** in this audit, so the exact current measured NAVs are unverified; the arithmetic conclusion above does not depend on them.
3. The seed set is derived from `survivalistNavBySeed` keys plus baseline rows (`:254-259`), so a baseline file with no survivalist entry still runs the operator drivers, and vice versa.
4. Driver exceptions propagate; there is no structured failure for an unexecutable rerun.

## How to fix

- Regenerate `COMMITTED_BASELINE_GATE_INPUT` from the current engine with `baseline-emit.ts` and review it so the survivalist NAV actually beats both operator baselines.
- Catch driver errors and return them as failures instead of throwing.

## Evidence class

Source-verified (committed constant arithmetic). Runtime not re-probed.
