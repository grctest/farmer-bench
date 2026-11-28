# Findings and fixes — performance-budget-gate farmer

Severity-ranked against **current** source. Every finding cites a live caller chain or a probe run on 2026-11-28. Stale findings that were fixed are listed at the end.

## P14-F1 — HIGH — Performance gates the harness, not the publication decision
**Finding.** `scripts/validity-gates.ts#runSelfCheck:278-308` computes `performanceParity` and folds `performance.pass && performanceParity.pass` into `harnessPass`/`pass`; `#runCollection:576-584` folds `performanceParity.pass` into `publishable`. But `src/farmbench/validity/gates.ts#validityReleaseReport:253-262` accepts only `ValidityEvidence` (V1–V10) and `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate:28-74` never runs the profiler. A budget breach therefore blocks a CLI exit, not `report.publishable`.
**Evidence.** source-verified caller chains above; runtime-probed `--self-check --pretty`: `performance.pass=true`, `performanceParity.pass=true`, `release.publishable=false` (V1–V5/V8 absent).
**Impact.** The documented publication decision cannot be flipped by a performance regression; only process exit can.
**Fix.** Add `v11?: { checks: readonly BudgetCheck[]; profileFailures: readonly string[] }` to `ValidityEvidence`, add `V11` to `ValidityGateId`/`GATE_NAMES`/`evaluateValidityGates`, and feed it from `runPerformanceProfile`/`comparePerformanceProfile` in both `publish-gate.ts` and `runCollection`.
**Regressions.** + all checks pass and empty failures → V11 pass. + `grid_night_close.p95Ms=301` → V11 fail and `publishable=false`.

## P14-F2 — HIGH — Release validity step is red on a baseline beatability failure
**Finding.** `scripts/release.ts#RELEASE_COMMANDS:101-112` runs `--self-check --baseline committed`. Probe: exit 1 with `baselineGate.pass=false`, failure `cash_out:1 heuristic 15075711c <= baseline 17243161c`. `runReleaseWorkflow` stops at `validity-gates` (`release.ts:176-184`), so a performance regression's marginal effect is masked by a pre-existing red step.
**Evidence.** runtime-probed `bun run scripts/validity-gates.ts -- --self-check --baseline committed --pretty`; source `baselines.ts#evaluateBaselineReleaseGate:210-237` and `#evaluateRecomputedBaselineReleaseGate:245-286`.
**Fix.** Reconcile `survivalistNavBySeed` with the committed `null`/`cash_out` driver baselines in `COMMITTED_BASELINE_GATE_INPUT` (or version the beatability policy) before treating this step as a meaningful performance gate.
**Regressions.** + heuristic > both baselines → gate pass, release proceeds. − lower heuristic by 1 cent → gate fails with the exact failure string.

## P14-F3 — MEDIUM — Budget and baseline label vocabularies are disjoint
**Finding.** `performance.ts#PERFORMANCE_BUDGETS:34-49` labels: tick, observation, dispatch_round, provider_day, catalog_load, scoring. `#PERFORMANCE_BASELINE.expectedP95Ms:529-537`: scoring_full, phase_commit, archive_write, archive_verify, manifest_write, grid_night_close, provider_day. Only `provider_day` overlaps.
**Evidence.** runtime-probed `checkBudget('grid_night_close', 101)` → `RangeError: unknown performance budget: grid_night_close`.
**Impact.** A persistence/archive/grid p95 breach cannot be expressed as a `BudgetCheck`; only the comparator can see it.
**Fix.** Add baseline-derived budget entries (or convert `comparePerformanceProfile.failures` into `BudgetCheck` rows) in one `LABEL → {budget, baselineP95}` registry.
**Regressions.** + `checkBudget('grid_night_close', 99).pass===true`. − `101` → `pass:false`.

## P14-F4 — MEDIUM — `calibrationAcceptanceGate` is report-only
**Finding.** `calibration.ts#calibrationAcceptanceGate:1333-1380` is called only by `scripts/calibration-report.ts:1101` (`buildCalibrationRelease`). `gates.ts#evaluateCalibration:487-508` consumes `CalibrationMetricEvidence[]` and never the acceptance object; `calibration:report` is absent from `RELEASE_COMMANDS`.
**Evidence.** repo-wide caller grep; `ValidityEvidence['v8']` shape at `gates.ts:163`.
**Fix.** Extend v8 with `acceptanceGate`, carry it through `parseCalibrationEvidence`, fail `evaluateCalibration` when `ok=false`, and add `calibration:report` to release.
**Regressions.** + in-band metrics → V8 pass. − unreviewed documented deviation → acceptance `ok:false` → V8 fail.

## P14-F5 — MEDIUM — No agent-facing or file-producing profile evidence
**Finding.** `src/farmbench/public/ops-validity.ts:1-53` exports no performance symbol; `scripts/validity-gates.ts#USAGE:48-84` has no `--profile/--out` flag. The profile is printed inside `--self-check`/`--collect` JSON only.
**Evidence.** source-verified barrel and usage block; profiler metadata fields at `performance.ts:225-236,511-521`.
**Fix.** Export `performanceBudgetStatus()` from the ops facet and add `--profile --out <path>` that writes a canonical-hashed JSON artifact.
**Regressions.** + command writes 7 labelled samples with platform/CPU metadata. − unknown label → skipped, not invented.

## P14-F6 — LOW — Design doc contradicts the new gating path
**Finding.** `lat.md/validity.md:41` says the grid parity number is "not a release gate: it never reaches ... a tool branch". Current `runSelfCheck.pass` and `runCollection.publishable` include `performanceParity.pass`, and `RELEASE_COMMANDS` runs `--self-check`.
**Fix.** Update `lat.md/validity.md#Performance profile evidence` to state that parity is a harness/release-step gate but still does not mutate state, score, settlement or tool branches. (This audit does not modify `lat.md/`.)

## Now-fixed (stale findings removed)
- **Stale F1 "committed baseline comparator and profiler have no caller" — FIXED.** `scripts/validity-gates.ts:38-41,278-279,576-577`.
- **Stale F3 "committed NAV baseline drift" — FIXED as cause.** `baselines.ts:114-132` now matches recompute; residual failure is P14-F2.
- **Stale F6 "runPerformanceProfile never produces the documented artifact" — FIXED at CLI level.** Profile with min/stdev/CPU/heap is emitted by both scripts; file-artifact flag remains P14-F5.
- **Stale F2 "no performance signal in release" — PARTIALLY FIXED.** `performanceParity.pass` now gates `pass`/`publishable` in the scripts, but not `validityReleaseReport`.
