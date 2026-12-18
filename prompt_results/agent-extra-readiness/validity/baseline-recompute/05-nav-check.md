# Stage 5 - NAV check

## Contract (docs)

`lat.md/validity-evidence.md#Baselines` (line 11): supplied evidence is recomputed "before it can
pass", and `lat.md/scoring.md#NAV and outcomes` defines NAV as the single farm-value authority with
both holding and forced-liquidation bases.

## What the code does

`src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate` (lines 265-277)
compares the rerun's `navCents` with the supplied `navCents` exactly (`!==`, no tolerance) and
also compares `outcome` exactly. The measured NAV is `snapshot(session.run).navCents`
(`src/farmbench/runner/lifecycle-drivers.ts#runPhaseLoop`, line 1726), which is the basis-tagged
NAV from `src/farmbench/engine/facade.ts#snapshot` (lines 397-402, 431-437): forced basis when
bankrupt, holding otherwise.

The heuristic NAV is compared separately in `recomputeHeuristicNavs` (lines 320-329) with the
one-cent tolerance described in [04-hash-check.md](04-hash-check.md), and the verified (measured)
value - not the supplied one - is what `evaluateBaselineReleaseGate` uses for beatability
(lines 279-284).

The committed NAVs themselves are the problem: see [03-committed-seed-rerun.md](03-committed-seed-rerun.md)
for the 15,075,711c vs 17,243,161c contradiction.

## Verdict

**NAV verification is implemented correctly and fails closed.** A favorable supplied NAV cannot
pass unless it equals the rerun, and the beatability check consumes the measured value. The
committed data, not the comparison logic, is broken.

## Findings

- No independent NAV finding beyond **H1** (committed values) and **L7** (heuristic tolerance).

## Fix

Same as H1: regenerate the committed values, and add a NAV-basis assertion to the baseline row
(`navBasis` is currently not recorded) so a holding/forced mix-up would be visible in the mismatch
string.
