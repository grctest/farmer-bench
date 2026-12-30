# Stage 4 — Settings and calibration

## Status

**Partially functional.** Tyre calibration and per-unit configure stamps exist.
There is no trailer configuration or load-securement mechanic on the truck
(SGT-F-06), and `configure_machine` is not the operation gate the prompt
assumes (SGT-F-09).

## Evidence matrix

| Requirement | Public tool / action and exact schema | Registration / availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol (evidence class) |
|---|---|---|---|---|---|---|---|---|---|
| `calibrate_equipment` with closed kinds and per-kind interval | `calibrate_equipment` (`machineId`, `kind`, optional `workerId`) — generated schema | `machinery` domain; phase `M/A/E`; handler validates `kind` in `CALIBRATION_KINDS` and `calibrationKindsForMachine` (truck kind → `['tyres']`) | `calibrateToolEntry` | stamps `calibrationDays[kind] = dayOrdinal`; accrues worker hours (0.5 h for tyres); rejects laid-up machine and freezing day | `createMachinerySystem#applyCalibrationConsequences` reads stamps; `regimeFuelUplift` adds `SOFT_TYRE_FUEL_UPLIFT_PCT` 8% when tyres overdue | `machine.calibrationDays`; invariants validate; `get_machinery_status` projects due/overdue | status exposes `calibration.overdueKinds` with due day | no cash/ledger line for calibration (worker time accrues pay) | `engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS` (`tyres: 365`), `tools/registry/machinery-logistics.ts#calibrateToolEntry` (source-verified) |
| Calibration resets the clock on the second truck only | `calibrate_equipment` | uses `machineId` index | same | mutates `machines[index]` | same | per-machine stamp | `get_machinery_status` per row | — | `tools/registry/machinery-logistics.ts#calibrateToolEntry` (source-verified) |
| Tyre pressure recorded per unit | `configure_machine` (`machineId`, `tyrePressureKpa`) | `machinery`; phase `M/A/E`; bounds validated against `MACHINE_PHYSICS_BOUNDS` | `configureMachineToolEntry` | stores `configure.tyrePressureKpa` on the machine; `configure` params validated in invariants | `fuelConsumptionPosting`/`machineWeightFuelUpliftPct` read configured weight; tyre pressure is a persisted seam | `MachineState.configure` per machine; invariants check bounds | status publishes `configure` | no direct ledger | `tools/registry/machinery-configure.ts`, `engine/machinery.ts#checkMachineConfigure` (source-verified) |
| Trailer configuration per unit | — | **no field / no tool argument** | — | none | — | no trailer seam exists on `MachineState` | — | — | `engine/state/types.ts` / `tools/registry/machinery-configure.ts` (source-verified) — SGT-F-06 |
| Load securement | — | **no gate** in `haulLoadGate` / `haulComplianceVerdict` | — | none | — | — | — | — | `engine/crop-haul.ts#haulLoadGate` (source-verified) — SGT-F-06 |
| Misconfigured second truck refused with actionable correction | `configure_machine` | power/capability/header checks → `IMPLEMENT_INCOMPATIBLE`; unknown option → `VALIDATION_ERROR`; too-light/high load is not a configure concept | `configureMachineToolEntry` | rejects before write | — | no write on rejection | code + reason + `enablingTool` | no ledger | `engine/machinery.ts#checkMachineConfigure`, `tools/registry/machinery-configure.ts` (source-verified) |
| Overweight axle / over-payload | `haul_load`; `activate_work_order` | `PAYLOAD_EXCEEDED`, `GVW_BREACH`, `SPRING_FROST_AXLE_LIMIT` | see stage 2 | refused before order creation / activation | same | no mutation | specific code + limits | none | `engine/crop-haul.ts#haulLoadGate` (source-verified) |
| Stale tyre calibration consequence | — | `tyresOverdue` reads `calibrationDays.tyres` with 365-day interval | `regimeFuelUplift` | adds 8% to fuel burn in work-order burn and Night tank draw | `createMachinerySystem` | `calibrationDays` persisted | status `overdueKinds` | none | `engine/calibration.ts#tyreFuelUpliftPct` (source-verified) |

## Observations

- `configure_machine` on a truck can stamp tyre pressure and factory options,
  but there is no trailer/hitch/axle configuration or securement state, so the
  "misconfigured second truck" concept reduces to the load gates of stage 2.
- Calibration of tyres is bounded to 0.5 worker-hours and cannot run while the
  truck is laid up or on a freezing day.

## Findings

- **SGT-F-06 (Medium):** no per-unit trailer configuration or load-securement
  mechanic.
- **SGT-F-09 (Low):** `checkMachineConfigure` is attachment/power only.

## Assessment

Tyre calibration, tyre pressure and per-unit stamped configuration are live.
Trailer configuration and securement are absent; the stage is partially
implemented.
