# Stage 8 — Evidence and settlement

Intent: does a budget/baseline breach block publication, or only produce an advisory profile?

## Evidence matrix

| Signal | Where it lands | Class | Blocking? |
|---|---|---|---|
| `checkBudget` failure | `performance.checks`/`performance.pass` → `harnessPass` → `--self-check` exit 1 → `runReleaseWorkflow` stops | source-verified | **Yes, via exit code.** |
| `comparePerformanceProfile` failure | returned `{pass:false, failures}` in memory; no caller | runtime-probed + source-verified | No. |
| `calibrationAcceptanceGate` blockers | `scripts/calibration-report.ts#buildCalibrationRelease` report only | source-verified | No. |
| `validityReleaseReport.publishable` | V1–V10 evidence only (`gates.ts:151-166,188-259`) | source-verified | Performance not an input. |

## Settlement analysis
No ledger/NAV state is mutated by any performance helper; all are pure measurements. Settlement of a release is the dry-run `dist/release.json` written by `scripts/release.ts#writeReleaseJson:117-148`. Its `checks` array records exit codes only, so a performance breach would appear as `validity-gates` exit 1 with no indication of *which* performance signal failed — the specific p95 breach is not in the artifact. The agent sees a blocked release but cannot attribute it to performance without rerunning `--self-check --pretty`.

## Verdict
The suspected advisory seam is **real for the committed baseline and calibration acceptance**, but **not for the per-sample budget suite**, which is live and fail-closed at the script boundary. The publish decision object itself remains performance-blind.

## Fix
Include a `performance` block (`checks`, `profileCompare`, `calibrationAcceptanceGate`) inside `validityReleaseReport` evidence and in `dist/release.json` `checks`, so a blocked release names the failing budget/baseline.
