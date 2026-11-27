# Stage 5 — NAV check

## Question

Is the recomputed NAV compared with the supplied NAV, with mismatch detected and blocking?

## Intended contract (docs)

`lat.md/scoring.md#NAV and outcomes:7-11` names `scoreFarmRun` and `computeNav` as the single source of truth with dual bases. `lat.md/state-model.md#NAV views:37-40` wraps the scoring fold for snapshots. `lat.md/validity-evidence.md#Baselines:9-11` frames NAV as the beatability measure: baselines show the benchmark is beatable but not trivial.

## What works

- The strict gate compares `measured.navCents !== baseline.navCents` in the same branch as the hash (`baselines.ts:222-229`) and prints both values in the failure string.
- `heuristicBeatsBaseline` (`baselines.ts:53-71`) rejects non-finite NAVs (58–63), and `compareBaselines` (74–92) fails closed when a heuristic NAV is missing for a driver.
- Probe: supplying `navCents: 29358947` for `null:1` and `26621421` for `cash_out:1` produced `fabricatedNavGate.pass: false` with both rows' recomputed NAVs (`19358948`, `16621422`) named in the failures. The CLI confirmed the same with `baselineGate.pass: false`.
- Terminal-basis scoring is consistent across paths: the CLI scripted run returned `navCents 21624454` and `terminal.total 21624454`, and `docs/reference/scripted-year-baseline.json:19` records the same terminal NAV.

## What is broken or missing for an AI agent

- **The NAV comparison verifies the baseline, then trusts the heuristic.** `evaluateBaselineReleaseGate:180-189` reads `input.survivalistNavBySeed[baseline.seed]` and decides `heuristicNav <= baseline.navCents` from the *supplied* number. Because the strict gate never recomputes the heuristic, an inflated NAV wins without any rerun artifact (Stage 6 / F1). This is the decision-relevant NAV comparison, and it is unverified.
- **`outcome` is ignored.** Probe `outcomeLieGate` supplied `outcome: 'bankrupt'` on a `completed` null run and still got `pass: true`. A claim about terminal state is parsed (`baselines.ts:145`) but never checked against `measured.outcome`.
- **NAV basis is not part of the input.** `scoreFarmRun` always carries holding and forced-liquidation bases (`lat.md/scoring.md#NAV and outcomes:7-11`), but the gate's single `navCents` field has no basis tag; a holding-basis number could be contrasted with a recomputed forced value without detection.
- **No profitability floor tie-in.** `lat.md/validity-evidence.md#Baselines:11` says the reference check "does not yet enforce a profitability floor", while `scripts/check-reference-year.ts:8,30-39` enforces `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` and `profitable`. The baseline gate itself enforces no floor at all; beatability alone is the release condition.

## Fix

1. Recompute the survivalist NAV and compare it to the supplied heuristic with an explicit tolerance; run beatability on the measured value (F1).
2. Add `basis: 'holding' | 'forced'` to `OperatorBaseline` and require it to match the recomputed basis.
3. Compare `measured.outcome` with `baseline.outcome` (F5).
4. Reconcile the profitability-floor documentation with `scripts/check-reference-year.ts` and define whether the baseline gate must also enforce one (F9).

## Evidence citations

`src/farmbench/validity/baselines.ts#evaluateBaselineReleaseGate:169-196`, `#heuristicBeatsBaseline:53-71`, `#compareBaselines:74-92`, `#evaluateRecomputedBaselineReleaseGate:222-235`; `lat.md/scoring.md#NAV and outcomes:7-11`; `lat.md/state-model.md#NAV views:37-40`; `lat.md/validity-evidence.md#Baselines:9-11`; `scripts/check-reference-year.ts:8,29-39`; `--seed 1` probe fields `fabricatedNavGate`, `outcomeLieGate`; CLI `cli-fab-all.json`.
