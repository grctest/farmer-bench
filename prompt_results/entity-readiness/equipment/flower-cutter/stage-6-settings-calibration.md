# Stage 6: Settings and calibration — `flower_cutter`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

A generic `mower` calibration exists for cutting height, but its live consequence only fires for `mow_forage`, not for a flower cut grade.
## Gate classification

| Gate | Result | Evidence class | Basis |
|---|---|---|---|
| Exposed | partial | source-verified | See trace/evidence matrix. |
| Reachable | partial | source-verified | See trace/evidence matrix. |
| Executed | partial | source-verified | See trace/evidence matrix. |
| Effective | pass | source-verified | See trace/evidence matrix. |
| Observable and recoverable | pass | source-verified | See trace/evidence matrix. |
| Settled and durable | pass | source-verified | See trace/evidence matrix. |
| Repeatable and economical | pass | source-verified | See trace/evidence matrix. |

**Stage findings:** FC-04.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public action | `calibrate_equipment` with `kind`, `machineId`. |
| Handler | `calibration.ts#CALIBRATION_KINDS` includes `mower` at a 365-day interval; `applyCalibrationConsequences` calls `mowerCutQualityLossPct`. |
| Engine mutation | Consequence branch is gated on `order.operation === "mow_forage"` (`machinery-system.ts:1118`), so a `cut_flowers`/`harvest` order gets no grade consequence. |
| Observation | Status exposes `calibrationDays`; no flower cut-height tolerance is published. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| No bogus planter/sprayer/combine interval invented for the cutter | source-verified | calibration.ts#mower 365 days | present |
| Live cut-height consequence for a flower cut | source-verified | machinery-system.ts:1118 | absent (FC-04) |
| Grade effect disclosed before acreage cut | source-verified | observe.ts#buildObservation | partial (FC-04) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; source-only audit makes no runtime-success claim.
