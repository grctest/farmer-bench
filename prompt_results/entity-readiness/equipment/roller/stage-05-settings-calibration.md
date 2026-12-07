# Stage 05 — Settings and calibration

**Stage question:** Does the roller avoid a fake planter/sprayer/combine calibration, while the tyre seam and any ballast/track setting are checked where the model exposes them, and are stale settings disclosed?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| Calibration kinds: planter 365, sprayer 180, combine 365, tyres 365, cultivator_depth 365 | `engine/calibration.ts:47-52`, `:84-91` | source-verified | true |
| No roller-specific fake kind | `engine/calibration.ts:47-52` | source-verified | true |
| Tyre fuel uplift when overdue | `engine/calibration.ts:363-365`; `engine/machinery-system.ts:1000-1030` | source-verified | true |
| Calibration consequences run on a real tick | `engine/machinery-system.ts:668`, `:1166` | source-verified | true |
| Configured options/ballast stored | `tools/registry/machinery-configure.ts:37` | source-verified | true |

## Trace

`configure_machine` (`machinery-configure.ts:37`) stamps attachment/options -> `calibrate_equipment` (`machinery-logistics.ts:113`) stamps `calibrationDays` -> Night `applyCalibrationConsequences` (`machinery-system.ts:1166`) reads overdue kinds -> fuel/behaviour -> persisted.

## Specifics and gaps

- The roller has no seed/chemical calibration; the only live shared seam is `tyres`.
- No stale-setting observation specific to the roller was found; the tyre debit surfaces through fuel cost.
