# Stage 6 - Calibration gate

**Question:** does `calibrationAcceptanceGate` turn calibration band dispositions into a publish decision?

## What the docs promise

`lat.md/validity.md` § *Calibration and performance*:

> `calibrationAcceptanceGate` turns band dispositions into a publish decision.

and § *Machine-readable acceptance blockers*: three bands stay red - `market-analyst-accuracy` and `market-analyst-bias` (`missing-observation`), `waterlogging-onset` (`unreviewed-deviation`) - and making them machine-readable does not turn blockers into passes.

## Trace

- `src/farmbench/validity/calibration.ts#calibrationAcceptanceGate` (lines 1416-1485) blocks on missing observations, incompatible units, unreviewed documented deviations and still-open registry blockers. Its only production caller is `scripts/calibration-report.ts#buildCalibrationRelease` (line 1310), which folds `acceptanceGate.ok` into `release.ok` (line 1379) and `runCalibrationReport` returns 1 when `!release.ok` unless `--report-only` (lines 1442-1449).
- `scripts/release.ts#RELEASE_COMMANDS` runs `calibration:report -- --evidence-out dist/calibration-evidence.json` (lines 129-139) with no `--report-only`, and `runReleaseWorkflow` stops on the first non-zero step (lines 291-302). So the acceptance gate **is** a hard release input.
- The V8 gate is a second implementation: `src/farmbench/validity/gates.ts#evaluateCalibration` (lines 1008-1069) re-checks one metric per `CALIBRATION_BANDS` id, duplicates, unknown ids, `CALIBRATION_ACCEPTANCE_BLOCKERS`, and `!withinBand && waived !== true`. `src/farmbench/validity/evidence.ts#parseCalibrationEvidence` (lines 561-603) keeps only `metrics` and optional `blockers`; the `acceptanceGate` object written by the calibration report is discarded.
- `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` surfaces `evidence.v8.blockers` as `calibrationBlockers` but does not consult them in `allowed` (lines 98-104, 140-143). V8 itself fails the bands.

## What works

- The acceptance gate is fail-closed and is not report-only in the release path.
- V8 enforces full band coverage (one metric per published band) and fails open acceptance blockers even if a metric says `withinBand: true`.
- The gate result (`acceptanceGate`) and blocker registry/reconciliation are printed in the calibration report JSON.

## What is broken/missing

**M-5 (Medium): two acceptance implementations, one discarded.** `calibrationAcceptanceGate` returns `ok/status/reason/blockers`, but V8 never reads that object; it re-derives an approximation from raw metrics. They can disagree: for a *stale* registry entry (a registered blocker whose band is now inside its band), the acceptance gate does not block (it only walks `blockerReconciliation.registered`, i.e. observed out-of-band), while `evaluateCalibration` blocks every metric id in the registry regardless of `withinBand` (`openBlockers`). Today all three blockers are out-of-band, so the verdicts coincide, but nothing keeps them in sync.

**M-6 (Medium): the open blockers make the release chain unreachable past calibration.** Because `calibration-report` exits 1 on the three open blockers, the later `validity-gates --collect` step - the only release step that runs `comparePerformanceProfile` - is never reached in `runReleaseWorkflow` on the current tree. The performance verdict is real but unobservable in the release that is supposed to consume it. (The `--collect` step also requires `dist/validity-evidence-input.json`, which does not exist on a clean checkout; see stage 7.)

**L-9 (Low): documented calibration helpers with no production caller.** `src/farmbench/validity/calibration.ts#runCalibrationSweep` is called only from `tests/unit/zz-todo-v3-contracts.test.ts` (the doc says it checks revenue against `REVENUE_GUARDRAIL`), and `calibrateCatalogRevenue` appears in `scripts/unused-exports-baseline.json`. They are published surfaces without a live settlement caller.

## Fix

- M-5: carry `acceptanceGate` into the V8 evidence (`parseCalibrationEvidence` should validate and return it) and make `evaluateCalibration` require `acceptanceGate.ok === true`, or delete the V8 re-derivation and consume the gate directly. Keep the stale-registry semantics in one place.
- M-6: order the release steps so the performance/budget verdict is produced before the calibration gate, or emit a separate perf report step that runs even when calibration is blocked. Do not make calibration report-only.
- L-9: wire `runCalibrationSweep` into the calibration report or drop the documented claim.
