# Stage 5 - NAV check

Is the recomputed NAV compared to the supplied NAV, with mismatch detected?

## Trace

Two NAV checks:

1. **Operator baseline NAV** - exact equality against the measured NAV, grouped with the hash check (`src/farmbench/validity/baselines.ts:265-272`).
2. **Survivalist heuristic NAV** - `recomputeHeuristicNavs` (`:294-332`) re-runs the survivalist driver and compares the supplied value:
   - `measured === null || !Number.isFinite(measured)` -> failure (`:316-319`).
   - `|supplied - measured| > HEURISTIC_NAV_TOLERANCE_CENTS` (1 cent, `:104`) -> failure and the seed is not added to `verifiedNav` (`:324-329`).
   - Otherwise `verifiedNav[seed] = measured` (`:330`), so beatability uses the measured value, not the supplied one.

Then `evaluateBaselineReleaseGate` requires `heuristicNav > baseline.navCents` for every `null`/`cash_out` row (`:226-230`).

## What works

- A mismatched supplied NAV is detected on both paths.
- The tolerance is applied only to the heuristic NAV, and the value used downstream is the measured one, so the tolerance cannot manufacture a win.
- Missing heuristic NAV fails (`:221-225`).

## What is broken or missing for an agent

1. **The committed constant fails beatability by arithmetic.** `survivalistNavBySeed['1'] = 15_075_711` (`:132`) is not greater than `cash_out`'s `17_243_161` (`:126`). `evaluateBaselineReleaseGate(COMMITTED_BASELINE_GATE_INPUT)` therefore returns `pass: false` with `cash_out:1 heuristic 15075711c <= baseline 17243161c`. Since the recompute either reproduces that value (same failure) or deviates (heuristic mismatch), the committed gate can never pass.
2. **The ±1-cent tolerance has no documented justification** in `lat.md/validity-evidence.md#Baselines`; it is a settlement rule that should be stated.
3. The survivalist driver's measured NAV is not recorded in the gate result, only in failure strings on mismatch - a passing run discards the measured numbers.

## How to fix

- Recompute the committed values so `survivalist > cash_out` and `survivalist > null` hold, or relax the rule if beating a cash-out strategy is not intended.
- Return the measured NAVs in `BaselineReleaseGate` for audit.
- Document the tolerance.

## Evidence class

Source-verified (committed constant arithmetic). Runtime not re-probed.
