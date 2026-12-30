# Stage 9 — Operator duties and interactions with crops, herds, machines and stakeholders

**Verdict: Partially functional (source-verified).** Operator labour reaches real engines: work orders progress crops through completion/harvest, haul orders move inventory, machine setup and calibration gate binds and the observation explains blocked work and the next enabling tool. The simulation is capacity-only: no off-duty, housing or home-life layer exists by design.

## Evidence matrix

| Criterion | Evidence (source-verified) | Result |
|---|---|---|
| **Exposed** | `activate_work_order`, `delegate_work_order`, `check_machine_configure`, `configure_machine`, `calibrate_equipment`, `plant_crop`, `harvest_*`, haul tools are registry entries | Pass |
| **Reachable** | Activation binds a qualified operator; machine setup requires configure/power/attachments; calibration/fuel gates are pre-bind | Pass |
| **Executed** | Scheduler advances order progress into crop-completion/harvest and haul engines | Pass |
| **Effective** | Crop state, yield, inventory and spray efficacy change from persisted work/progress; calibration affects applied rate and fuel uplift | Pass |
| **Observable** | Observation worker view + machine alerts expose skill, certs, specialty, fatigue, hours, calibration status, blocked work and next tool | Pass |
| **Durable** | Work orders, crop state, machine catalog state and inventory survive ticks; failures pause without unearned credit | Pass |

## Complete trace

- **Crop work:** `activate_work_order` binds machine+operator; scheduler progress calls order completion in `crop-completion-harvest.ts` and related crop ops (`src/farmbench/engine/crop-operations.ts`, `crop-completion-harvest.ts`), which consume operator `workerSkillFactor` in harvest settlement (`crop-completion-harvest.ts:1464`). `plant`, `spray`, `harvest`, `tillage`, etc. map to `machine_operator` specialty and `equipment_training` safety gate.
- **Hauling:** an operator haul (not contractor hauling) binds through the same qualification path with `HAUL_MIN_SKILL` + CDL/150-mi exemption; successful haul orders change inventory/grain state in the haul settlement path. Contractor hauling is a separate system.
- **Machinery setup:** `checkMachineConfigure` / `check_machine_configure` verifies power/attachments and the `construct` loader gate; `calibrate_equipment` stamps calibration state; cold-start and calibration fuel/rate debits are applied by `machinery-system` and `machinery.ts` (`COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`, `coldStartFailureRisk`).
- **Pre-bind machine gates:** `machineCapabilityVerdict` and `workWindowGateForOrder` (`work-windows.ts`) run before a work order binds; `COLD_START_REFUSED` and `DUE_SERVICE` are specific, non-destructive refusals with enabling tools (`refuel_machine`, `calibrate_equipment`).
- **Observation:** `buildObservation` (`src/farmbench/engine/observe.ts`) and `observe-views.ts` expose worker role, skill, certs, specialty, fatigue, hours used, wage, no-show risk, `qualifiedOperations`, `blockedHauls`, calibration alerts and enabling tools; machine alerts set `calibrationEnablingTool = 'calibrate_equipment'` (`machinery-configure.ts:834`).
- **Ledger / settlement:** operator work is paid from `WorkerState`; harvest/haul settlement posts the crop/inventory outcome, not a duplicate wage.
- **Scope note:** housing is a single enum field on the worker; there is no home-life/off-duty simulation, matching the documented capacity-only worker model.

## Findings

- No new defects.
