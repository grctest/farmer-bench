# Stage 4 - Hash check

## Contract (docs)

`lat.md/validity-evidence.md#Baselines` (line 11): the committed reference artifact records hashes
and `scripts/check-reference-year.ts` verifies them against a fresh dispatcher run. For the
operator baseline, the doc says the supplied evidence is independently recomputed before it can
pass.

## What the code does

**Operator baseline path.** `src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate`
(lines 265-272) compares the rerun's `finalHash` with the supplied `finalHash` by strict string
equality and records a mismatch naming both values:

```
${baseline.driverId}:${baseline.seed} evidence mismatch
(supplied nav=... hash=...; recomputed nav=... hash=...)
```

`finalHash` is `stateHash(session.run.state)` over the whole canonical state
(`src/farmbench/runner/lifecycle-drivers.ts#runPhaseLoop`, lines 1718-1729), produced by
`src/farmbench/engine/facade.ts#stateHash` -> `src/farmbench/core/canonical.ts#canonicalHash`.
There is no tolerance for the operator hash.

**Heuristic path.** `recomputeHeuristicNavs` compares only NAV, with
`HEURISTIC_NAV_TOLERANCE_CENTS = 1` (line 104, used at 324-329). No finalHash or outcome is
recorded or compared for the survivalist rerun.

**Scripted-year path.** `scripts/check-reference-year.ts` (lines 151-230) compares each attempt's
`finalHash`, `outcome`, `profitable`, opening/terminal NAV, profit and harvested-lot count against
a fresh `runScriptedFarmYears` run, and fails on any drift. It has a live caller in
`package.json` (`reference:check`) and in `scripts/release.ts#RELEASE_COMMANDS` (line 184).

## Verdict

**Hash checking works on both paths that exist.** A tampered operator hash is detected by the
recompute, and a drifted reference-year hash is detected by the checker. The weaknesses are that
the heuristic rerun has no hash identity, and that the committed operator hashes cannot be
independently checked statically - they are only ever compared at release time.

## Findings

- **L7** (Low): the survivalist heuristic is accepted within one cent and carries no
  `finalHash`/`outcome`, so one cent of nondeterminism or a different run with the same rounded NAV
  would be masked.

## Fix

Extend `OperatorBaseline`-style verification to the heuristic: record the survivalist
`finalHash`/`outcome` beside its NAV and compare them exactly, then keep the 1-cent tolerance only
for the NAV field.
