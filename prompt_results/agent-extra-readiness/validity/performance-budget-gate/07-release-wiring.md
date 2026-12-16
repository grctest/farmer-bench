# Stage 7 - Release wiring

## Is any performance/calibration failure part of `validityReleaseReport` or `runReleaseWorkflow`?

**Partially (source-verified).**

| Check | In `validityReleaseReport`? | In `runReleaseWorkflow`? |
|---|---|---|
| p95 profile vs `PERFORMANCE_BASELINE` (`comparePerformanceProfile`) | No (it is not a V-gate) | **Yes indirectly**: `--collect` includes `performanceParity.pass` in `publishable` (validity-gates.ts:684-685), and the step exit code blocks release |
| Night-close shard parity (`parity.pass` inside the profile) | No | Yes, same path |
| `PERFORMANCE_BUDGETS` absolute suite (`runPerformanceSuite`) | No | No |
| Calibration band acceptance (`calibrationAcceptanceGate`) | No (V8 ignores it) | Yes via the `calibration-report` step exit code |
| Registry calibration gate | No | Yes via the same step |

## Details

- `RELEASE_COMMANDS` has no `--self-check` and no `--profile` entry
  (release.ts:120-190); only `--collect` runs the profile comparison.
- `comparePerformanceProfile` in collection uses the non-strict variant, so
  unknown labels are skipped (stage 5).
- `dist/release.json` carries none of the performance verdicts
  (release.ts:488-517), so a post-hoc reader of the release record cannot see
  them.

## Verdict

The p95 baseline is a real release gate through the collection exit code. The
absolute budgets are advisory profiles outside `--self-check`.
