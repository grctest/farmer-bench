# Stage 4: Settings and calibration: best and worst

**Stage verdict: Partially functional.** Evidence class: **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `calibrate_equipment` and `configure_machine` are single admitted registry entries. |
| Reachable | PASS | Catalog applicability admits `tyres` for any `kind: 'truck'`. |
| Executed | PASS | Handler stamps `calibrationDays[kind]` and persisted `configure` on the named `machineId`. |
| Effective | PARTIAL | Calibration clock lives and is priced at Night, but a purchased truck is not stamped with a tyre clock at acquisition (TR2-CALIBRATION-STAMP). |
| Observable and recoverable | PASS | Status publishes `calibrationDays`, `configure`, `installedOptions`; misapplied kind returns `CALIBRATION_NOT_APPLICABLE`. |
| Settled and durable | PASS | Stamp persists on `MachineState`; Night `applyCalibrationConsequences` prices overdue units. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Complete trace

- **Public tool/action and schema.** `calibrate_equipment` (`src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`, order 69, phase M/A/E) with `kind` drawn from `CALIBRATION_KINDS`; `configure_machine` (`src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`).
- **Registration/availability.** Both in `TOOL_REGISTRY` via `orderedTools`; `providerVisibleTools` admits them; `validateToolArgs` checks the kind enum from the declared schema.
- **Handler.** `calibrate_equipment.invoke` (machinery-logistics.ts 118–311): resolves `machineId`, validates `kind` (132–146), checks catalog applicability via `calibrationKindsForMachine` (148–163), enforces lay-up/frozen gates (164–203), charges worker hours (204–276), stamps `calibrationDays[kind] = dayOrdinal(...)` (277–286), returns `nextDueDay` from `CALIBRATION_INTERVAL_DAYS[kind]` (287–310). `configure_machine` writes `machine.configure` keyed by the exact `machineId`.
- **Engine mutation.** `src/farmbench/engine/calibration.ts#calibrationDue` (157), `#calibrationOverdue` (293) and `#calibrationFuelUpliftPct` (375) read the stamped `calibrationDays` map; constants `CALIBRATION_KINDS` (39–52, includes `tyres`), `CALIBRATION_INTERVAL_DAYS` (76–88, `tyres: 365`), `CALIBRATION_WORKER_HOURS` (58–73, `tyres: 0.5`), `SOFT_TYRE_FUEL_UPLIFT_PCT = 0.08` (277–278). `src/farmbench/engine/machinery.ts#checkMachineConfigure` (849–981) prices attachment/header switch hours at 0.5/1 h and 8 kph.
- **Scheduler/Night caller.** `applyCalibrationConsequences` invoked unconditionally in `createMachinerySystem` (`src/farmbench/engine/machinery-system.ts`, 665) so an overdue tyre clock changes burn/quality at Night, not merely a notice.
- **Persisted state/invariants.** `MachineState.calibrationDays` keyed by kind; `MachineState.configure`/`installedOptions` per truck; invariants allow the optional map.
- **Observation/alert.** `get_machinery_status` publishes `calibrationDays`, `configure`, `installedOptions` (781–796) — config-obs caveat resolved.
- **Ledger/NAV settlement.** Calibration charges worker pay through the labour path (machinery-logistics.ts 248–261) and no separate repairs/cash line (per tool description, 117); overdue calibration consequences are engine debits from Night.
- **Exact source symbols.** `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#calibrationKindsForMachine`; `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#calibrationOverdue`; `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`; `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays`.

## Entity-specific checks

- `calibrationKindsForMachine` maps `kind: 'truck' → ['tyres']` (machinery-logistics.ts 95), so `calibrate_equipment {machineId, kind:'tyres'}` on the second truck is admitted and resets the 365-day clock on that ID alone. A wrong kind (e.g. `combine`) is rejected with `CALIBRATION_NOT_APPLICABLE` naming the valid kinds.
- **TR2-CALIBRATION-STAMP (Low):** `deliveredCalibrationDays` (machinery.ts tools 324–339) stamps only `plant→planter`, `spray→sprayer`, `harvest→combine`. The truck's capabilities (`haul`/`unload_grain`/`transport_machine`) map to nothing, so a newly bought second truck has **no** `calibrationDays.tyres` until the agent discovers and calls `calibrate_equipment`. The mechanic is live and callable, but the clock is not primed at acquisition — a real agent-friction gap.
- Overweight axle / stale calibration / beyond-payload worst cases are handled by `haulComplianceVerdict` (stage 2) and `checkMachineConfigure` overload gates, not by a truck-specific "settings" tool; a misconfigured second truck is rejected with an actionable correction (`IMPLEMENT_INCOMPATIBLE`, `LOADER_OVERLOAD`, or `PAYLOAD_EXCEEDED`).

## Findings

- **TR2-CALIBRATION-STAMP (Low)** — truck purchase does not prime the 365-day tyre calibration clock.

## Resolved since prior audit

- **config-obs** resolved: status publishes `configure`/`installedOptions` (machinery.ts tools 795–796).

Back to the [pack index](README.md).
