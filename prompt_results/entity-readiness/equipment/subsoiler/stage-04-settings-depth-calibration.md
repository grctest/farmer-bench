# Stage 4 — Settings, depth and calibration

Verdict: **Not functional for the defining deep-tillage seam.** A `till` pass always applies one generic compaction multiplier; no working depth or shank spacing is expressible in a work order or consumed by the completion handler. The advertised depth calibration does not exist; the live calibration kinds are planter/sprayer/combine/tyres only.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| `applyFieldOperationCompletion` till relief = `compaction * 0.7 * policy.compactionFactor`, wet adds 0.15 | `engine/crop-operations.ts#applyFieldOperationCompletion:1091-1105` | source-verified (SUB-02) |
| `WorkOrderEffectData` has no `till` variant; only plant/fertilize/harvest/spray/irrigate/terminate/haul/lime/tile/winterise/forage/verify | `engine/scheduler/work-orders.ts#WorkOrderEffectData:86-220` | source-verified |
| `machinePhysicsForOrder` reads only `implementWeightKg`, `tyrePressureKpa`, `trafficLaneId` | `crop-operations.ts#machinePhysicsForOrder:96-140` | source-verified |
| Schema admits `depthIn`, `depthMm`, `planterDepthIn` for `start_work_order`, but no till handler reads them | `tools/input-schema-fallbacks.json` (`start_work_order`); grep: `depthIn` only in `registry-work-order-planting.ts:606`, `depthMm` only in `registry-work-orders.ts:1220` | source-verified |
| `CALIBRATION_KINDS = planter/sprayer/combine/tyres`; intervals 365/180/365/365; no depth/tillage kind | `engine/calibration.ts# CALIBRATION_KINDS:35`, `#CALIBRATION_INTERVAL_DAYS:56` | source-verified |
| Live calibration consequences require `machine.calibrationDays` and only price sprayer/planter/tyre notices + fuel uplift | `machinery-system.ts#applyCalibrationConsequences:620-715`, `#regimeFuelUplift:465-490`; `calibration.ts#calibrationFuelUpliftPct:257` | source-verified |

## Full trace

- **Public tool/action + schema.** `start_work_order` (fallback schema admits `depthIn/depthMm` but they are inert for `till`), `activate_work_order`, `calibrate_equipment` (`tools/registry/machinery-logistics.ts:44`, schema keys `kind`).
- **Registration/availability predicate.** `calibrate_equipment` validates `kind` against `CALIBRATION_KINDS` (`machinery-logistics.ts:77-91`); no depth kind can be passed.
- **Handler.** `applyFieldOperationCompletion` till branch (`crop-operations.ts:1091`) computes `compacted = min(1, wetBase*0.7*policy.compactionFactor + uplift)` and writes `field.compaction`, residue, OM, `lastTillageYearIndex/Day`. No settings parameter is read.
- **Engine mutation.** `compactionUplift` (`soil-grading.ts:93`), `tillagePolicyFor` (`tillage-policy.ts:69`), `withOrganicMatter`; no depth-tiered or rooting-depth field exists (`state/field-state.ts:43,61` only `drainage`, `compaction`).
- **Scheduler/Night caller.** Scheduler calls completion for completed field-work orders (`scheduler/index.ts:1623-1629`); machinery tick calls `applyCalibrationConsequences` nightly (`:297`).
- **Persisted state + invariants.** `field.compaction` is a single `[0,1]` scalar; no `workingDepth`, `shankSpacing`, `tillageDepth`, or per-depth layer in `MachineState`/`FieldState`; invariants check bounded compaction.
- **Observation/alert.** `buildFieldObservation` publishes `compaction` and `tillageSystem`; no depth readout; calibration notices only for sprayer/planter/tyres.
- **Ledger/NAV settlement.** Compaction reaches harvest grading (`crop-completion.ts:921`) and NAV soil adjustment (`scoring.ts:347`), so relief is economically material — but depth is not, so a shallow pass earns the same relief as a deep one (SUB-02/SUB-11).

## Gates (7)

| Gate | Status | Note |
|---|---|---|
| Exposed | Fail for depth | No till-depth action or schema; generic `till` only. |
| Reachable | Fail for depth | No state field can hold depth/spacing. |
| Executed | Fail for depth | Completion ignores any depth argument. |
| Effective | Partial | Compaction changes, but identically for all passes. |
| Observable+recoverable | Partial | No depth disclosure or verification tool. |
| Settled+durable | Pass | Compaction persists and is scored. |
| Repeatable+economical | Fail for depth | Cannot distinguish right-depth from shallow pass. |

## Findings

SUB-02 (High), SUB-11 (Medium), SUB-12 (Low — symbol location drift for `dieselQuoteCentsPerL`). See `findings-and-fixes.md`.
