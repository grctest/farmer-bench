# Findings and fixes

Ranked. Counts: Critical 0, High 0, Medium 1, Low 3.

## BASE-01 — Trust-based `evaluateBaselineReleaseGate` remains exported (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/validity/baselines.ts#evaluateBaselineReleaseGate` (210-237).
- Why: it accepts supplied NAV values as truth. Its only production caller is the recompute gate (which passes verified NAV), but it is exported and could be imported directly. No public barrel exports it, so exposure is internal-only.
- Exact fix: stop exporting it (make it module-private), or require a `verified: true` brand only the recompute gate can set.
- Regression (positive): `evaluateRecomputedBaselineReleaseGate(COMMITTED_BASELINE_GATE_INPUT).pass === true` when hashes are current.
- Regression (negative): a fabricated favorable input fails through the strict gate with a mismatch string.

## BASE-02 — File-supplied baseline seeds are not bound to the committed seed set (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/validity/baselines.ts#parseBaselineGateInput` (147-203); `scripts/validity-gates.ts:614-628`.
- Why: `--baseline <file>` recomputes whatever seeds the file names. Because the baseline is re-run, the NAV is genuine for that seed, but a caller can pick a seed whose operator baseline is easy to beat. Only the literal `committed` input is seed-pinned.
- Exact fix: compare supplied seeds against the committed seed set (or reject anything other than `committed`), e.g. require `seed ∈ {'1'}` and `driverId` rows to match `COMMITTED_BASELINE_GATE_INPUT`.
- Regression (positive): a file reproducing the committed rows passes.
- Regression (negative): a file with seed `'999'` (or an extra seed) fails with an explicit "seed not committed" failure.

## BASE-03 — Heuristic finalHash is never verified (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/validity/baselines.ts#recomputeHeuristicNavs` (294-333).
- Why: only NAV is compared for the survivalist run; a run with the same NAV but a different terminal state would pass.
- Exact fix: include `survivalistHashBySeed` in the committed input and compare `runLifecycleDriver(...).finalHash` exactly.
- Regression (positive): matching NAV and hash passes.
- Regression (negative): matching NAV with a wrong hash fails.

## BASE-04 — Inconsistent tolerance and overridable horizon (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/validity/baselines.ts:104` (`HEURISTIC_NAV_TOLERANCE_CENTS`), `:252` (`days = options.days ?? 365`), `:266` (exact baseline NAV compare).
- Why: operator NAV is exact while heuristic NAV gets 1 cent; and `days` can be overridden, so a baseline artifact could be validated on a non-365 horizon without that horizon being recorded in the committed input.
- Exact fix: use one documented tolerance policy and pin `days` (record it in `COMMITTED_BASELINE_GATE_INPUT`; reject an override that differs).
- Regression (positive): 365-day committed input passes.
- Regression (negative): `{ days: 30 }` fails unless the committed input declares 30.
