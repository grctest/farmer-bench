# Stage 4 — Settings and calibration (`grain_truck_25t`)

Verdict: **Partially functional**. Tyre calibration resets a live 365-day clock and its overdue debit raises truck fuel burn; however there is no trailer/load-securement seam at all, and the status tool never exposes the 25-short-ton payload or a calibrated-setup read.

## Evidence matrix

| Claim | Status | Evidence class | Source symbol(s) | Gate |
|---|---|---|---|---|
| `CALIBRATION_KINDS` includes `tyres`; `CALIBRATION_INTERVAL_DAYS.tyres = 365` | Confirmed | source-verified | `engine/calibration.ts:35-40,56-63` | Exposed |
| `calibrate_equipment` stamps the ordinal and consumes worker-hours | Confirmed | source-verified | `tools/registry/machinery-logistics.ts:41-179`; `engine/calibration.ts:46-53` | Executed |
| Overdue tyres add 8% fuel uplift on active work (including haul) | Confirmed | source-verified | `engine/calibration.ts:187,248-269`; `engine/machinery-system.ts:465-490` | Effective |
| `configure_machine` validates/stamps `tyrePressureKpa` and `ballastKg`/`implementWeightKg` | Confirmed | source-verified | `tools/registry/machinery-configure.ts:249-333`; `engine/state/foundation-seams.ts:281` | Executed |
| Trailer configuration / load securement recorded on the truck | **Gap (GT-009)** | source-verified | `tools/registry/machinery-configure.ts:315-334` (no trailer field); `engine/state/land-state.ts:20-80` | Effective |
| `get_machinery_status` exposes payload / calibration readiness | **Gap (GT-009)** | source-verified | `tools/registry/machinery.ts:239-300` (`calibrationDays` only) | Observable |
| Overweight/misconfigured truck refused at gate with actionable correction | **Gap (GT-002)** | source-verified | `engine/scheduler/machine-capability.ts:68-220`; `engine/calibrated-livestock.ts:476-489` | Effective |

## Full trace

**Public tool / action + exact schema.** `calibrate_equipment` (`tools/registry/machinery-logistics.ts:41-179`, domain `machinery`, phase `M/A/E`; generated schema admits `machineId`/`machine_id`, `kind`, `workerId`/`worker_id`/`operatorId`/`operator`). `configure_machine` (`tools/registry/machinery-configure.ts:19-425`; schema admits `attachmentId`, `headerId`, `cropId`, `operation`, `options`/`optionIds`, `ballastKg`, `implementWeightKg`, `tyrePressureKpa`, `seedPlateId`). `get_machinery_status` read (`:184-305`). Schemas assembled at `tools/registry.ts:243-256`.

**Registration / availability predicate.** Both tools are single entries in `machineryToolEntries` (`tools/registry/machinery.ts:180`) and provider-visible (`tools/registry.ts:520-522`); no placeholder/shadow registration; phase gate `M/A/E` via `isToolAvailableInPhase`.

**Handler → engine mutation.** `calibrate_equipment` rejects unknown machine and out-of-set `kind` (`:52-90`), accrues worker hours through `updateWorkerDay` (`:95-142`), stamps `machine.calibrationDays[kind] = dayOrdinal(yearIndex, day)` (`:143-151`) and reports `nextDueDay` using `CALIBRATION_INTERVAL_DAYS[kind]` (`:152-175`). `configure_machine` runs `checkMachineConfigure` (`engine/machinery.ts:463-524`) for power/capability/crop-scope, validates option capability and weight/tyre bounds (`tools/registry/machinery-configure.ts:162-313`) and stamps `configure.{attachmentId,headerId,seedPlateId,ballastKg,tyrePressureKpa,implementWeightKg}` (`:315-334`), charging option price to `equipment`/`cash` (`:339-359`) and field-edge switch distance to a bound order (`:361-391`). **No trailer identity, securement state or payload stamp is written.**

**Scheduler / Night caller.** `regimeFuelUplift` (`engine/machinery-system.ts:465-490`) calls `calibrationOverdue('tyres', machine.calibrationDays?.['tyres'], now)` for every active order; `calibrationFuelUpliftPct` (`engine/calibration.ts:257-269`) yields SOFT_TYRE_FUEL_UPLIFT_PCT 0.08 when overdue, folded into `machineFuelBurnL` at `:193-203`. `applyCalibrationConsequences` (`:620-716`) publishes a `TYRES_UNCALIBRATED` notice. Tyre pressure is separately consumed by soil compaction on field work (`engine/crop-operations.ts:101-140`, `engine/soil-grading.ts:95-102`) — not by haul settlement.

**Persisted state + invariants.** `calibrationDays` and `configure` bounds validated at `engine/state/invariants-foundation.ts:267-300`; `CALIBRATION_KINDS` closed union keeps unknown kinds out.

**Observation / alert.** `TYRES_UNCALIBRATED` notice (`machinery-system.ts:703-713`) and `CALIBRATION_STATUS` nightly notice (`:334-353`); `get_machinery_status` exposes `calibrationDays` and `coldStartRiskPct` but no payload or trailer state.

**Ledger / NAV settlement.** Calibration debits worker pay via `labour` (no direct cash for owner); the overdue fuel uplift increases the `fuel`/`inventory` posting (`engine/machinery.ts:770-794`) and thereby reduces cash; option price posts to `equipment`/`cash`. No securement/trailer value enters NAV.

**Exact source symbols.** `engine/calibration.ts:35-63,187,248-269`; `tools/registry/machinery-logistics.ts:41-179`; `tools/registry/machinery-configure.ts:19-425`; `engine/machinery.ts:463-524,770-794`; `engine/machinery-system.ts:193-203,334-353,465-490,620-716`; `engine/crop-operations.ts:101-140`; `engine/soil-grading.ts:95-102`; `engine/state/invariants-foundation.ts:267-300`; `engine/state/land-state.ts:20-80`.

**Evidence class.** `source-verified` throughout. No runtime probe.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ~ (tyre fuel/calibration real; trailer/securement absent) · Observable+recoverable ~ (no payload/securement readout) · Settled+durable ✓ · Repeatable ✓.
