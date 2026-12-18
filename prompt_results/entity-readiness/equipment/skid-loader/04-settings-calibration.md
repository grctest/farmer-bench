# Stage 4 — Settings and calibration: best and worst

**Stage verdict: Fully functional** (prior SKL-CAL-SCOPE caveat for loaders is resolved).

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| `CALIBRATION_KINDS` / `CALIBRATION_INTERVAL_DAYS` reset the clock | `src/farmbench/engine/calibration.ts` lines 39–91 | source-verified | Pass |
| A loader has an applicable calibration routine (`tyres`, 365-day) | `src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine` line 96 `loader: ['tyres']`; `#calibrateToolEntry` lines 148–163 | source-verified | Pass (resolved) |
| `calibrate_equipment` stamps a persisted `calibrationDays[kind]` and reports `nextDueDay/nextDueYearIndex` | `calibrateToolEntry` lines 277–311 | source-verified | Pass |
| `configure_machine` records attachment, ballast, tyre pressure and installed options rather than trusting a label | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` lines 513–546, 645–688 | source-verified | Pass |
| A job requiring an attachment the loader lacks is refused with an actionable path | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` lines 385–423 (`enablingTool: configure_machine` / `buy_machine`) | source-verified | Pass |
| Stale calibration has a live Night consequence in the machinery pass | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (called line 665) | source-verified | Pass |
| Lay-up and freezing days refuse calibration | `calibrateToolEntry` lines 164–203 (`MACHINE_LAID_UP`, `FROZEN_GROUND`) | source-verified | Pass |

## Complete loop trace

- **Exposed.** `calibrate_equipment` is `calibrateToolEntry` (order 69, phase `M/A/E`, domain `machinery`) and `configure_machine` is `configureMachineToolEntry` (order 47.5). Both are admitted by `TOOL_REGISTRY`; the calibrate schema requires a `kind` drawn from `CALIBRATION_KINDS`.
- **Reachable.** `calibrationKindsForMachine` reads the catalog row for the machine's `equipmentId`; for `skid_loader` (`kind: loader`) it returns `['tyres']`. A caller passing any other kind is refused with `CALIBRATION_NOT_APPLICABLE` and the valid list. Lay-up and freezing are explicit gates with retry hints.
- **Executed.** The handler resolves the machine, validates `kind`, checks applicability/gates, records worker hours through `updateWorkerDay` (owner default `W-owner`, unpriced but recorded; a named hand must exist, be employed, uninjured and under 90 fatigue), and stamps `calibrationDays[kind] = dayOrdinal(year, day)`.
- **Effective.** `nextDueOrdinal = dayOrdinal + CALIBRATION_INTERVAL_DAYS[kind]` (365 for tyres) is persisted as the clock. `machinery-system.ts#applyCalibrationConsequences` consumes persisted calibration stamps at Night; `src/farmbench/tools/registry/machinery-logistics.ts#machineryServiceDiagnostics` publishes hours/distance-until-service and stale stamps for read-back. `configure_machine` persists `attachmentId`, `configure.{ballastKg,tyrePressureKpa,installedOptions,implementWeightKg}`; wrong attachment sub-task/overload is refused by `checkMachineConfigure` via `constructAttachmentGate`.
- **Observable and recoverable.** Codes: `VALIDATION_ERROR` (bad kind), `CALIBRATION_NOT_APPLICABLE` (with `validKinds`), `MACHINE_LAID_UP` ("resumes after the next season unlay"), `FROZEN_GROUND` ("retry after thaw"), `NO_OPERATOR`, `OPERATOR_EXHAUSTED`; all non-destructive. The activation gate names `configure_machine`/`buy_machine` for a missing or unsuitable attachment.
- **Settled and durable.** Calibration consumes worker hours/pay through the labour seam (no separate cash/repairs line, per the tool description); the `calibrationDays` stamp persists across ticks and years and feeds Night consequences. `configure` writes persist on the machine record and are read by capability and compaction/wear paths. Post-invoke invariants guard all writes.
- **Repeatable and economical.** Re-calibrating inside the interval resets the 365-day clock again (an allowed paid/owner-hour action); a second season sees the persisted stamp. Best case = fresh tyre calibration and correctly fitted attachment; worst case = stale calibration and a mismatched/unowned attachment, both refused or debited. No runtime probe was performed.

**Bottom line:** For `skid_loader`, calibration is live (`tyres`/365 days) and settings are persisted, state-derived and caller-proof. The previous "loader has no calibration routine" caveat is resolved in current source.
