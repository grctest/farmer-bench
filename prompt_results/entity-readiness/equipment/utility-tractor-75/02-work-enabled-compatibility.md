# 2. Work enabled and compatibility (power, mount, crop scope, headers/options)

## Scope

`transport_machine` capability; the 75-hp T1 ceiling; `checkMachineConfigure`; attach 0.5 h / header 1 h switch time and switch travel; refusal of over-tier implements; and whether a compatible implement drives a persisted crop/haul outcome.

## Evidence matrix

| Requirement | Exact source symbol(s) | Evidence class | Result |
|---|---|---|---|
| Tractor carries `transport_machine` | catalog row `capabilities: ["transport_machine"]`; `machineCapabilityVerdict` | source-verified | Pass |
| Catalog has implement power ceiling at 75 hp | T1 implements with `required_power_hp <= 75`; 150-hp chisel plow / cultivator / subsoiler are T1 but 150 hp | source-verified | Pass (tractor cannot pull them; `assertNoOrphanImplements` guarantees a tractor exists for each, the 150-hp one) |
| Configure refuses over-tier implement | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (line 894) `powerHp < requiredPowerHp` → `IMPLEMENT_INCOMPATIBLE` | source-verified | Pass |
| Binding refuses an incapable power unit | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (line 134) checks mount, capability, and `required_hp` | source-verified | Pass |
| Attach switch = 0.5 h; header switch = 1 h | `machinery.ts#ATTACH_SWITCH_HOURS` (823), `#HEADER_SWITCH_HOURS` (825), `checkMachineConfigure` | source-verified | Pass |
| Switch travel uses 8 kph | `machinery.ts#SWITCH_TRAVEL_KMH` is **fallback only**; `configure_machine` passes `travelSpeedKphFor` → catalog 30 kph (`switchKm 15` for 0.5 h) | source-verified | **Deviation from prompt text (F-UT75-02 context)** |
| A compatible implement reaches a persisted outcome | `configure_machine` stamps `attachmentId`; `machineCapabilityVerdict` gates binding; scheduler progresses the order; crop completion/`machinePhysicsForOrder` reads the stamped attachment | source-verified | Pass (plant/spray/till/roll/mulch et al. drive crop/harvest effects) |
| Header compatibility / crop scope / mount | `checkMachineConfigure` + `headerCoversCrop` (1029); `machineCapabilityVerdict` header crop-scope check | source-verified | Pass |
| Factory options | `resolveFactoryOptions` / `factoryOptionCapabilityMismatch` in `configure_machine`; purchase/lease options in `buy_machine`/`lease_machine` | source-verified | Pass |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `configure_machine` (order 47.5, M/A/E). Hand-written schema via handler description + generated fallback: accepts `machineId`/`machine_id`, `attachmentId`/`attachment_id`, `headerId`/`header_id`, `operation`, `cropId`, `options`/`optionIds`, `seedPlateId`, `implementWeightKg`, `tyrePressureKpa`, `ballastKg`, `subTask`, `actualLoadT`, `misuseOverride`, `fieldId`, `workerId` (normalized aliases). |
| Registration / availability | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`; phase `M/A/E`; `availableToolsForState` admits it whenever the phase admits (no `prerequisite`/`available` predicate). |
| Handler | Resolves the power unit and (through `resolveFleetBinding`) the attachment/header fleet records — refusing `UNKNOWN_MACHINE`, `MACHINE_OUT_OF_SERVICE`, `MACHINE_NOT_DELIVERED`, `MACHINE_LAID_UP`, `DUE_SERVICE`. Calls `checkMachineConfigure` with catalog `power_hp`, `required_power_hp`, capabilities, operation, switch speed from `travelSpeedKphFor`. On success stamps `machine.attachmentId`/`headerId` (and `configure`) and, when a live order exists, adds `switchHoursPending`/`totalDistanceKm`/`remainingDistanceKm`. |
| Engine mutation | `MachineState.attachmentId`, `.headerId`, `.configure` (ballast/tyre/weight/options); `WorkOrderState.switchHoursPending` and switch distance; `WorkOrderState.totalDistanceKm`/`remainingDistanceKm`. |
| Scheduler / Night caller | Scheduler dispatch re-runs `machineCapabilityVerdict` on active orders and weather-paused resumes; `createOperationWorkOrder` / `applyCropWorkOrderCompletion` use the stamped attachment; `machinery-system` Night wear applies implement fouling. |
| Persisted state & invariants | Attachment id is validated by `invariants-foundation.ts#assertMachineSeams` (bounded id); rule: a work order cannot bind a machine that cannot power the implement (`machineCapabilityVerdict`), and a configured attachment is cleared on sale (`detachSoldMachine`). |
| Observation / alert | `get_machinery_status` publishes `attachmentId`, `headerId`, `configure`, `installedOptions`; configure refusals carry `reason` and the enabling tool. |
| Ledger / NAV settlement | No direct ledger posting on configure (switch hours are charged to the order's scheduled time); factory options in `buy_machine`/`lease_machine` add to purchase price / lease share. |
| Exact source symbol(s) | `engine/machinery.ts#checkMachineConfigure`, `#ATTACH_SWITCH_HOURS`, `#HEADER_SWITCH_HOURS`, `#SWITCH_TRAVEL_KMH`, `#travelSpeedKphFor`, `#headerCoversCrop`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `tools/registry/machinery-configure.ts#configureMachineToolEntry`; `tools/registry-work-orders.ts` implement speed selection. |

## Notes

- `configure_machine` checks the implement's `mount` against the power unit's `kind`, so a combine header cannot be fitted to the tractor (`IMPLEMENT_INCOMPATIBLE`); a loader attachment requires a loader.
- The power ceiling is enforced both at configure and at dispatch (the shared `machineCapabilityVerdict` is the same gate used by the scheduler), so there is no silent bypass that could bind a 150-hp implement to the 75-hp tractor.
- The switch-travel claim in the prompt ("8 kph switch travel") does not match the current source: the tractor's catalog `working_speed_kph: 30` is the live authority for `switchKm` (0.5 h → 15 km); 8 kph is only `FALLBACK_TRAVEL_SPEED_KMH`. The 30 kph rating does not drive field-work speed (the implement's `working_speed_kph` / 6 kph default does) or road haul (the tractor publishes `fuel_l_per_km: null`). See **F-UT75-02**.
- `transport_machine` itself is an operation with no agronomic effect; it accrues fuel/odometer/distance via the machinery system and is accepted as a work-order operation by `start_work_order`, but with `fuel_l_per_km: null` the tractor burns its 7 L/h rate rather than distance fuel.

## Finding

- **F-UT75-02 (Medium)** — 30 kph catalogue speed governs switch travel only; road/haul burn falls back to 7 L/h, field work is implement-governed (see [findings-and-fixes.md](findings-and-fixes.md)).

## Stage status

**Partially functional** (source-verified): the compatibility and power gates are live and complete; the advertised 30 kph travel rating is not wired into transport/field time or fuel.
