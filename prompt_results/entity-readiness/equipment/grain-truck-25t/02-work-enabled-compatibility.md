# Stage 2 — Work enabled and compatibility (power, mount, crop scope, headers/options)

**Stage verdict: Partially functional**
Evidence: **source-verified** + **committed-artifact**. No runtime probe.

## Evidence matrix

| # | Claim | Exact source symbol | Result | Class |
|---|---|---|---|---|
| 2.1 | Truck carries `haul`/`unload_grain`/`transport_machine`, 25-short-ton payload | `equipment.json#263-267`; `EQUIPMENT_OPERATIONS#26-27` | Pass | committed-artifact |
| 2.2 | `checkMachineConfigure` refuses incompatible implement/header/load | `machinery.ts#checkMachineConfigure#849-981` (`IMPLEMENT_INCOMPATIBLE#820-826`, `LOADER_OVERLOAD`) | Pass | source-verified |
| 2.3 | Haul order checks payload, 80,000-lb GVW, Feb–Apr 15,000-lb axle before binding | `crop-haul.ts#haulLoadGate#387-455`; `scheduler/index.ts#haulComplianceVerdict#424-495`; `calibrated-livestock.ts#axleLimitLb#710-713`, `#CALIBRATED_MACHINERY#669-671` | Pass | source-verified |
| 2.4 | CDL 150-mile farm exemption gates binding from persisted distance | `registry-work-order-activation.ts#536-577`; `task-assignments.ts#cdlGateForHaul#312-342`, `#FARM_CDL_EXEMPT_MILES=150#210` | Pass (but unreachable: see TR-CDL-UNREACHABLE) | source-verified |
| 2.5 | Legal load moves bushels to buyer/bin and settles | `tool/logistics.ts#haul_load#946-1291`; `crop-haul.ts#applyHaulWorkOrder#463-710` (deterministic receipt lot, storage handling fee, provenance) | Pass | source-verified |
| 2.6 | Overweight/out-of-exemption order refused, not silently hauled | `haulComplianceVerdict` returns `GVW_BREACH`/`AXLE_FROST_LIMIT`/`PAYLOAD_EXCEEDED`; activation returns `REGULATORY_BLOCK`; `haul_load` returns gate code before freight post (`logistics.ts#1127-1133, #1198-1228`) | Pass | source-verified |
| 2.7 | Payload weight computed from actual crop test weight | `crop-haul.ts#410-411` and `scheduler/index.ts#445` use fixed `DEFAULT_BUSHEL_WEIGHT_LB=56` (`elevator.ts#40`); `crop-quality.ts#publishedTestWeightBandForCrop#2669-2685` exists but is used only for grading | **Fail** — TR-PAYLOAD-WEIGHT | source-verified |
| 2.8 | `unload_grain` capability executable on the truck | `machinery-logistics.ts#unload_grain#616-793` rejects `machine.grainTankCapacityBu === undefined` (`#638-644`); truck `grain_tank_bu: null` (`equipment.json#262`) | **Fail** — TR-UNLOAD-DEAD | source-verified |

## Complete trace

- **Public tool / action + schema.** `configure_machine` (`machinery`, `configure`, `M/A/E`, declared TypeBox handler keys in `input-schema-fallbacks.json`); `haul_load` (`logistics`, `haul_load`, `M/A/E`, generated closed schema); `activate_work_order` / `create_operation_work_order` work-order path; `unload_grain` (`machinery`, `unload_grain`, `M/A/E`).
- **Registration and availability.** All single-entry (`registry.ts#TOOL_BY_NAME`); `configureMachineToolEntry` exported once via `machinery.ts#configureToolEntries#103`; `haul_load` gated by delivery booking + slot (`logistics.ts#1094-1105, #1313-1322`).
- **Handler.** `configure_machine` resolves attachment/header against the catalog (`machinery-configure.ts#250-343`), calls `checkMachineConfigure#348-379`, stamps `configure` seam (`#645-688`). `haul_load` resolves buyer/queue/machine, calls `haulLoadGate#1127-1133`, creates a `haul` work order with `haul_grain` effect (`#1134-1144`), then `activateOperationWorkOrder#1186-1194` before posting freight.
- **Engine mutation.** `applyMachineWear`/odometer on progress; `applyHaulWorkOrder` moves `hauledBushels` from source lot to `L-<order.id>-ELEV` and posts `storage`/`cash` handling fee (`crop-haul.ts#469-710`); `checkMachineConfigure` charges field-edge switch km/hours to a bound order (`machinery-configure.ts#718-780`).
- **Scheduler / Night caller.** `machineCapabilityVerdict` binds truck work to catalog capabilities and refuses laid-up/grounded/overdue units (`scheduler/machine-capability.ts`); `machineBreakdownProbability` and `applyMachineWear` run on the machinery tick; `activateOperationWorkOrder` runs the CDL/axle/compliance gates at dispatch (`registry-work-order-activation.ts#533-629`).
- **Persisted state and invariants.** `machine.attachmentId`/`headerId`/`configure`, `state.workOrders` with `haul_grain` effect, `state.inventory` received lot, `state.scheduled` delivery; `assertStateInvariants` post-invoke and post-tick; work-order machine references validated (`invariants.ts#934-940`).
- **Observation / alert.** `get_machinery_status` publishes `capabilities`, `payloadTons`, `configure`, `installedOptions`; `haul_load` returns `truckCapacityBu`, `distanceKm`, `freightCents`, gate data, enabling tool `activate_work_order`; axle refusal returns `reschedule`/`reduce_bushels` hint (`haulComplianceVerdict#436, #469`).
- **Ledger / NAV settlement.** Freight `marketing` debit / `cash` credit (`logistics.ts#1230-1245`); handling fee `storage` debit / `cash` credit (`crop-haul.ts#555-564`); grain value moves by `takeRatio` into the received lot (`#565-575`); no caller price accepted.
- **Exact source symbols.** `equipment.json#263-267`; `catalog/equipment.ts#8-30`; `engine/machinery.ts#849-981`; `engine/crop-haul.ts#387-455, #463-710`; `engine/scheduler/index.ts#424-502`; `engine/calibrated-livestock.ts#669-671, #710-713`; `engine/task-assignments.ts#210, #276-342`; `tools/registry-work-order-activation.ts#536-629`; `tools/registry/logistics.ts#946-1291`; `tools/registry/machinery-configure.ts#145-794`; `tools/registry/machinery-logistics.ts#616-793`; `engine/crop-quality.ts#2669-2685`.
- **Evidence class.** source-verified for gates; committed-artifact for catalog capability/payload row.

## Gate assessment

Exposed ✓ · Reachable ✓ (haul) · Executed ✓ (haul) · Effective ✓ (haul) · Observable ✓ · Settled ✓ · Repeatable ✓ (source-level). For `unload_grain` on this truck: advertised but not executable (TR-UNLOAD-DEAD); for non-56-lb crops the payload/GVW/axle math is wrong (TR-PAYLOAD-WEIGHT).

Back to the [pack index](README.md).
