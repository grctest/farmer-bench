# Stage 4 — Settings and calibration

**Verdict for this stage: partially functional (source-verified).** The
calibration clock is live and reachable, but for the loader the only applicable
kind (`tyres`) has a notice-only consequence (F-02).

## Requirement

Best: correct attachment/ballast/tyre pressure inside the 365-day tyre
interval. Worst: mismatched attachment or stale calibration.
`calibrate_equipment` with `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS` resets
the clock; `configure_machine` records the attachment rather than a caller label;
a job requiring an unavailable attachment is rejected with an actionable
configuration path.

## Evidence matrix

| Gate | Status | Evidence class | Source symbol | Note |
|---|---|---|---|---|
| Calibration kinds | pass | source-verified | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` | `tyres` is the loader's kind via `calibrationKindsForMachine` (`kind: 'loader' → ['tyres']`) |
| Tyre interval 365 | pass | source-verified | `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | `tyres: 365` |
| Calibration tool live | pass | source-verified | `src/farmbench/tools/registry/machinery-logistics.ts#calibrate_equipment` | gates: kind applicability, laid-up, freezing, worker availability; stamps `calibrationDays[kind]`, charges worker hours |
| Calibration resets clock | pass | source-verified | same | `calibrationDays.tyres = dayOrdinal(...)`; next due published |
| Tyre/ballast/attachment recorded | pass | source-verified | `src/farmbench/tools/registry/machinery-configure.ts#configure_machine` | stamps `configure.ballastKg`, `configure.tyrePressureKpa`, `configure.attachmentId`, bounds validated |
| Attachment not trusted from label | pass | source-verified | same + `#resolveFleetBinding` | attachment must resolve to an owned `MachineState`; catalog id is derived from the owned record |
| Stale calibration consequence | **partial** | source-verified | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` | `if (overdue('tyres'))` only adds a `TYRES_UNCALIBRATED` notice; no fuel-burn or compaction uplift is posted |
| Missing-attachment rejection | pass | source-verified | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | `requiredAttachmentId` / `attachmentKind` mismatch → `IMPLEMENT_INCOMPATIBLE` with `enablingTool: configure_machine` / `buy_machine` |
| Mismatched attachment rejected | pass | source-verified | `src/farmbench/engine/machinery.ts#checkMachineConfigure` | `WRONG_ATTACHMENT` unless `misuseOverride`, which prices +25% hours |
| Tyre pressure bounds | pass | source-verified | `MACHINE_PHYSICS_BOUNDS` in `src/farmbench/engine/state/foundation-seams.ts` | validated in `configure_machine` |

## End-to-end trace

- **Exposed**: `calibrate_equipment` (order 69) and `configure_machine` (order
  47.5), both provider-visible in the machinery registry.
- **Reachable**: `calibrate_equipment` requires a valid `kind` in
  `CALIBRATION_KINDS`, membership in `calibrationKindsForMachine` (loader →
  `tyres`), not laid up for the current year, not freezing, and a valid worker
  (owner default `W-owner`; owner hours are charged to `wellbeing`).
  `configure_machine` requires an owned machine and (for an attachment) an
  owned attachment machine.
- **Executed**: calibration writes `machine.calibrationDays[kind] = ordinal`;
  configure writes attachment/options and, when an order is live, charges the
  0.5 h switch to it.
- **Effective**: only some kinds are effective. `sprayer`, `planter`,
  `irrigation`, `cultivator_depth`, `mower`, `baler` and `mulcher` all mutate
  work/quality in `applyCalibrationConsequences`; `tyres` does not. For the
  skid loader, the only applicable kind is `tyres`, so an overdue loader
  calibration is observable but has no measured effect on fuel or wear.
- **Observable**: status publishes `calibration.rows` with `overdue` and
  `overdueDays`; `TYRES_UNCALIBRATED` notice.
- **Settled**: calibration stamps persist in the machine record across ticks;
  worker pay accrues through `updateWorkerDay`.

## Defect summary

- **F-02 (Medium)**: loader tyre calibration is advisory-only; fuel burn and
  wear never read `calibrationDays.tyres`.

