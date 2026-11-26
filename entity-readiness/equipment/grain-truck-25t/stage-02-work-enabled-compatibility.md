# Stage 2 — Work enabled and compatibility (`grain_truck_25t`)

Verdict: **Partially functional**. The truck carries `haul`/`unload_grain`/`transport_machine` and work orders queue/bind a real machine and operator, but the payload limit, 80,000 lb GVW and Feb–Apr 15,000 lb spring-axle limit never gate a haul, and binding checks fleet-wide rather than per-machine capability.

## Evidence matrix

| Claim | Status | Evidence class | Source symbol(s) | Gate |
|---|---|---|---|---|
| Catalog capabilities `haul`, `unload_grain`, `transport_machine`; payload_tons 25 | Confirmed | source-verified (catalog row committed-artifact) | `catalog/data/equipment.json:263-267` | Exposed |
| `EQUIPMENT_OPERATIONS` admits all three operations | Confirmed | source-verified | `catalog/equipment.ts:8-29` | Exposed |
| `checkMachineConfigure` rejects an attachment that cannot perform the named operation | Confirmed | source-verified | `engine/machinery.ts:463-524`; `tools/registry/machinery-configure.ts:143-160` | Executed |
| `machineCapabilityVerdict` rejects grounded / undelivered / out-of-service machines | Confirmed | source-verified | `engine/scheduler/machine-capability.ts:68-104` | Reachable |
| CDL 150-mile farm exemption is live at activation and auto-dispatch | Confirmed | source-verified | `engine/task-assignments.ts:174,250-304`; `engine/scheduler/index.ts:293-305`; `tools/registry-work-order-activation.ts:291-292` | Executed |
| `grossVehicleWeightLb = 80000`, `axleLimitLb(2..4)=15000`, `springFrostRestrictionsActive` are **not called** by any handler | Gap (GT-002) | source-verified | `engine/calibrated-livestock.ts:439-449,476-489`; re-export only at `engine/machinery.ts:3-9` | Effective |
| Catalog `payload_tons` has no reader; `truckCapacityBu` hardcodes the elevator constant 25 | Gap (GT-002) | source-verified | `catalog/equipment.ts:106`; `engine/elevator.ts:27,35,50-57` | Effective |
| Capability gate checks fleet capability, not the bound machine's | Gap (GT-004) | source-verified | `engine/scheduler/machine-capability.ts:107-140` | Effective |
| `haul_load` reports `truckCapacityBu`/`truckLoads` and refuses nothing overweight | Gap (GT-002) | source-verified | `tools/registry/logistics.ts:702-704,832-840` | Effective |

## Full trace

**Public tool / action + exact schema.** `haul_load` (`tools/registry/logistics.ts:617-852`, domain `logistics`, action `haul`, `phase:'M/A/E'`; generated schema admits `fieldId`/`field_id`, `lotId`/`lot_id`, `bushels`/`qty`/`quantity`, `dest`, `machine_id`, `operator_id` — alias `destination` and `operatorId` are read by the handler but not admitted by the generated key set). `schedule_delivery` (`:853-932`), `configure_machine` (`tools/registry/machinery-configure.ts:19-425`), `activate_work_order` (`tools/registry-work-order-activation.ts`). Schemas built at `tools/registry.ts:243-256` from `tools/input-schema-fallbacks.json`.

**Registration / availability predicate.** `logisticsToolEntries` (`tools/registry/logistics.ts:615`) and `machineryToolEntries` (`tools/registry/machinery.ts:180`) spread into `TOOL_REGISTRY` (`tools/registry.ts:113-193,380-429`); one name each, no placeholders; `availableToolsForState` (`:498-517`) adds no truck-specific domain gate.

**Handler → engine mutation.** `haul_load` resolves field and lot (`:628-669`), ranks destinations (`:673-682`), requires a same-day delivery booking (`:683-701`), computes `truckLoads`/freight from `truckCapacityBu()` and posts freight (`:702-704,788-814`), creates a `haul` work order with `effectData.kind:'haul_grain'` (`:742-759`) and activates it with `machineId`/`operatorId` (`:760-787`). On scheduler completion `applyHaulWorkOrder` (`engine/crop-haul.ts:24-109`) decrements the source lot, mints `L-<order>-ELEV` at the elevator, posts the 3¢/bu handling fee and increments tickets — the real grain movement. No payload, GVW or axle check appears in any of these steps.

**Scheduler / Night caller.** `machineCapabilityVerdict` (`:68-220`) gates both `activate_work_order` (`:563`) and scheduler auto-dispatch (`engine/scheduler/index.ts:698-710,994`); it blocks grounded/undelivered/out-of-service and, for spray/harvest only, the bound machine's capability (`:122-140`). For `haul`/`transport`, `operatorQualifiedForOperation` enforces `HAUL_MIN_SKILL=0.5` and `cdlGateForHaul` (`scheduler/index.ts:161,293-305`); truck slots are counted at `:309-327,730-738,1029-1030`.

**Persisted state + invariants.** Work-order `machineId`/`operatorId` non-null at `engine/state/invariants.ts:462-465`; bound machine uniqueness at `:842`; `effectData.kind` coupling at `invariants-foundation.ts:705-809`. Passenger-side `configure` seams bounded at `invariants-foundation.ts:267-363`.

**Observation / alert.** `get_machinery_status` reports `grounded`, `delivered`, `hoursUntilService`, `calibrationDays` (`tools/registry/machinery.ts:239-300`); work-order `enablingTool:'activate_work_order'` is returned by `haul_load` (`:829`). No GVW/axle/payload rejection code exists.

**Ledger / NAV settlement.** Freight posts `marketing`/`cash` at `logistics.ts:788-814`; the hauled lot carries value through `applyHaulWorkOrder` and is priced by `settle_elevator` (`:936-1085`); handling fee posts `storage`/`cash`.

**Exact source symbols.** `catalog/data/equipment.json:248-268`; `catalog/equipment.ts:8-29,106`; `engine/calibrated-livestock.ts:439-449,476-489`; `engine/machinery.ts:3-9,463-524`; `engine/elevator.ts:27,35,50-57`; `engine/scheduler/machine-capability.ts:68-220`; `engine/scheduler/index.ts:161,293-327,698-738`; `engine/task-assignments.ts:174,250-304`; `tools/registry-work-order-activation.ts:291-292,563`; `tools/registry/machinery-configure.ts:143-160`; `tools/registry/logistics.ts:617-852`; `engine/crop-haul.ts:24-109`.

**Evidence class.** `source-verified` throughout; catalog row is `committed-artifact`. No runtime probe.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ~ (GVW/axle/payload dead; per-machine capability not checked) · Observable+recoverable ~ (no compliance rejection code) · Settled+durable ✓ · Repeatable ✓.
