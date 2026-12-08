# Verification

## What verified

- `PERFORMANCE_BUDGETS` and `PERFORMANCE_BASELINE` are defined and exported
  (`performance.ts:34-49,592-605`).
- `checkBudget` compares against the named budget and sets `pass`
  (`performance.ts:60-76`).
- `measureBudget` warms up then median-of-four (`performance.ts:85-99`).
- `comparePerformanceProfile` compares p95 against
  `expected * toleranceMultiplier` and aggregates parity failures
  (`performance.ts:623-649`).
- `runCollection` includes `performanceParity.pass` in `publishable`
  (`scripts/validity-gates.ts:667-668`).
- `calibrationAcceptanceGate.ok` is part of the `calibration-report` exit
  decision (`scripts/calibration-report.ts:1351-1359,1443-1446`).

## What did not verify (not re-probed)

- Actual measured timings / whether a budget currently fails.
- Runtime exit codes (no bash, no provider, no dispatcher probe).
- Whether the two analyst bands are still unobserved at runtime (read from docs).

## rg queries used

- `requiresRerunForRuleChange|assertReplacementOnlyForHarnessError|detectAdapterDrift|replaceHarnessFailedAttempt|calibrationAcceptanceGate|comparePerformanceProfile|checkBudget`

## Evidence summary

| Symbol | Production caller | Blocks release? |
| --- | --- | --- |
| `checkBudget` | only `--self-check` | No |
| `comparePerformanceProfile` | `--collect`, `--profile`, `--self-check` | Yes via `--collect` |
| `calibrationAcceptanceGate` | `calibration-report` | Yes (currently always) |

## Fixed setup

seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not
re-probed.

## Enhancement pass

Re-verified every finding against current source; no runtime was run (no bash,
no dispatcher probe, no model provider, no lat CLI).

- F14-1: `RELEASE_COMMANDS` (`scripts/release.ts:118-190`) contains no
  `--self-check`; `performance.pass` only feeds `harnessPass`
  (`scripts/validity-gates.ts:381-388`).
- F14-2: unknown labels `continue` (`performance.ts:638-642`);
  `runCollection` calls the non-strict compare (`validity-gates.ts:661`);
  `--profile` has its own labelCoverage (`validity-gates.ts:298-303`).
  Corrected the fix: `comparePerformanceProfileStrict` does not detect a
  missing sample label.
- F14-3: `calibrationAcceptanceGate` blocks on missing observations
  (`calibration.ts:1409-1430`); the two analyst bands appear in
  `CALIBRATION_ACCEPTANCE_BLOCKERS` (`calibration.ts:314-333`) and have no
  observation in `buildDefaultCalibrationObservations`
  (`calibration-report.ts:663-1234`); `calibration-report` exits 1 unless
  `--report-only` (`calibration-report.ts:1442-1446`).
- NEW-01: `--profile`'s `pass` omits `comparison.pass`
  (`validity-gates.ts:311`).
- NEW-02: `performanceProfileGate` has no caller; `comparePerformanceProfileStrict`
  is called only by it (`performance.ts:651-698`).

Could not re-verify: actual measured timings, current budget breaches and
runtime exit codes (runtime not re-probed).

Read/grep queries used:

- Reads: `src/farmbench/validity/performance.ts`, `scripts/validity-gates.ts`,
  `scripts/release.ts`, `src/farmbench/validity/calibration.ts:1330-1529`,
  `scripts/calibration-report.ts:440-560,640-1451`, `lat.md/validity.md`.
- Greps: `market-analyst` over `src` and `scripts`;
  `performanceProfileGate|comparePerformanceProfileStrict|runPerformanceSuite|runPerformanceProfile|PERFORMANCE_BASELINE|checkBudget`
  over `*.ts`; `--profile|validity:gates|validity-gates` over the repo.

Evidence classes: every enhancement claim is source-verified; no new
committed-artifact, runtime-probed or historical claims. Counts: confirmed 3,
corrected 0, invalidated 0, new 2.
