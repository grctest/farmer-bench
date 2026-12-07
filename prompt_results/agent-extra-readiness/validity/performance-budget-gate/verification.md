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
