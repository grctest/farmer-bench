# Stage 4: Settings and calibration: best and worst

**Stage verdict: Fully functional** (source-verified; runtime not re-probed). Prior RT1-CAL-SCOPE is resolved: a paired planter's overdue debit now changes a persisted stand.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `calibrate_equipment` single provider-visible entry; closed `kind` enum |
| Reachable | PASS | catalog-applicable kind required; lay-up/frozen gates disclosed |
| Executed | PASS | stamps `calibrationDays[kind]`; worker hours through labour path |
| Effective | PASS | tyre debit changes fuel; planter debit changes persisted stand; sprayer debit posts cash |
| Observable and recoverable | PASS | `CALIBRATION_NOT_APPLICABLE`, `FROZEN_GROUND`, `MACHINE_LAID_UP` with hints |
| Settled and durable | PASS | `calibrationDays` persisted; `withRecomputedResale` keeps resale consistent |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Trace

`calibrateToolEntry` (`src/farmbench/tools/registry/machinery-logistics.ts:109`) requires a `CALIBRATION_KINDS` kind (`src/farmbench/engine/calibration.ts:39`: twelve kinds, tyres interval 365), checks `calibrationKindsForMachine` (`:65`: tractor → `['tyres']`, planter → `['planter']`), refuses laid-up/frozen machines, stamps `calibrationDays[kind] = dayOrdinal(...)` (`:277-284`), charges `CALIBRATION_WORKER_HOURS` through `updateWorkerDay`, and returns next due day. `calibrationOverdue` (`calibration.ts:293`) treats a missing stamp as never calibrated.

Consequences are live, not notices-only: `regimeFuelUplift` (`src/farmbench/engine/machinery-system.ts:978-1019`) feeds `calibrationFuelUpliftPct` with `tyresOverdue` for every active order, so soft tyres raise burn via `UNCALIBRATED_SEED/…` constants (`calibration.ts:375-389`). `applyCalibrationConsequences` (machinery-system.ts:1215) posts a real cash waste debit and efficacy stamp for an overdue sprayer and emits named notices for planter/till/irrigation/mower/baler. Persisted planter effect: `applyCropWorkOrderCompletion` selects the bound planter/attachment and applies `planterSeedErrorPct` (0.12) and `unevenEmergencePenaltyPct` to stand population and seed quality (`src/farmbench/engine/crop-completion.ts:931-960`), using the calibration stamp rather than a caller label. `configure_machine` (stage 2) records the chosen implement in `attachmentId`/`configure`; a mismatched implement is refused by the power/capability gate before work.

## Entity-specific checks

- The tractor itself carries `tyres` calibration (365-day interval); a correct ballast/tyre-pressure setup inside that interval avoids the 8% soft-tyre fuel debit.
- A paired 16-row planter's stale calibration persists an emergence/population loss in the stand; recalibrating the planter clears it.
- A bare tractor without a planter has no planter routine by design - the planter is a separate catalog machine with its own calibration.

## Findings

- No open stage-specific finding. Prior RT1-CAL-SCOPE resolved in current source; see `findings-and-fixes.md`.

Back to the [pack index](README.md).
