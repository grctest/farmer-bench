# Stage 5 — Settings, calibration and tolerances

A mulcher is not a planter, sprayer or combine; the design intent is that no
fake per-machine calibration debt is manufactured, while genuinely exposed
settings (tyres) still bite. This stage is largely clean; one minor drift is
recorded.

## Evidence matrix

| Claim | Source symbol / location | Class | Gate |
|---|---|---|---|
| `CALIBRATION_KINDS` = planter, sprayer, combine, tyres — no mulcher kind | `engine/calibration.ts#CALIBRATION_KINDS` (35-40) | source-verified | Exposed |
| Intervals planter 365, sprayer 180, combine 365, tyres 365 | `calibration.ts#CALIBRATION_INTERVAL_DAYS` (56-63) | source-verified | Exposed |
| `calibrationOverdue` treats missing record as overdue; tyres uplift applies to any active order | `calibration.ts:202-230`, `machinery-system.ts#regimeFuelUplift` (465-490) | source-verified | Effective |
| Consequences only debit spray over-application, planter population and tyre notice | `machinery-system.ts#applyCalibrationConsequences` (620-716) | source-verified | Effective |
| `calibrate_equipment kind=tyres` stamps the debt and consumes 0.5 worker-hours | `tools/registry/machinery-logistics.ts#calibrateToolEntry` (41-179) | source-verified | Executed / Recoverable |
| No cutting-height / residue-spread setting is exposed for the mulcher | No schema key or handler reads such a setting for `mulch` | source-verified | Exposed (informational) |
| Combine settings are checked only for `harvest` orders | `machinery-system.ts#applyCombineLoss` (736-824) | source-verified | Exposed |

## Full trace

- **Public tool/action + exact schema.** `calibrate_equipment` (`domain:
  machinery`, `action: calibrate`, phase `M/A/E`) has a generated closed schema
  with `machineId`, `kind`, `workerId`. `configure_machine` accepts
  `tyrePressureKpa`, `ballastKg`, `implementWeightKg` with bounded validation
  (`machinery-configure.ts:280-313`). There is no mulcher-specific setting key.
- **Registration / availability predicate.** `calibrateToolEntry` is spread into
  `machineryToolEntries` (`tools/registry/machinery.ts:841`), `configureMachineToolEntry`
  at 679; both are in `TOOL_REGISTRY` once, phase `M/A/E`.
- **Handler.** `calibrateToolEntry.invoke` validates `kind` against
  `CALIBRATION_KINDS`, fails closed on unknown machine/worker, stamps
  `calibrationDays[kind] = dayOrdinal(...)` (machinery-logistics.ts:143-149).
- **Engine mutation.** `calibrationDays` is persisted on `MachineState`; worker
  fatigue/pay accrue through `updateWorkerDay` when a hired hand is named. No
  state mutation occurs for a `mulch` order from `applyCalibrationConsequences`
  (it has no spray/planter/tyres-debt branch that moves state for mulch beyond a
  notice when `calibrationDays` exists).
- **Scheduler / Night caller.** `regimeFuelUplift` is called by both the
  machinery Night pass (`machinery-system.ts:192-202`) and the scheduler's
  `workOrderFuelBurnL` (`432-455`), so tyre debt changes live fuel burn.
- **Persisted state + invariants.** `MachineState.calibrationDays` bounds are
  validated in the state/foundation invariant modules.
- **Observation / alert.** `TYRES_UNCALIBRATED` notice
  (`machinery-system.ts:703-713`), `CALIBRATION_STATUS` nightly notice (335-353),
  `get_machinery_status.calibrationDays` (`machinery.ts:288`).
- **Ledger / NAV settlement.** Worker pay through the labour seam; no direct
  mulcher calibration ledger posting.
- **Exact symbols:** `CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS`,
  `calibrationOverdue`, `applyCalibrationConsequences`, `regimeFuelUplift`,
  `calibrateToolEntry`, `applyCombineLoss`.
- **Evidence class:** source-verified.

## Gate results

Exposed PASS · Reachable PASS · Executed PASS · Effective PASS (no fabricated
mulcher calibration) · Observable PASS · Settled PASS · Repeatable PASS.

**Stage verdict: fully functional.** One informational note, not a finding:
a never-calibrated mulcher carries the default tyres-overdue fuel uplift (8%),
but this is a generic tractor/tyre debt that the agent can clear with
`calibrate_equipment kind=tyres`, not a fake mulcher debt.
