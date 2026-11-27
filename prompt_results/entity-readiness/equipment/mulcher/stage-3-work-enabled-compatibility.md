# Stage 3 — Work enabled and compatibility

The persona must be able to bind the mulcher (75 hp tractor, 4.6 m header) to a
real `mulch` or `terminate_cover` work order, pay 0.5 h attach and 8 kph travel,
and be refused when the power unit, operator or machine state is wrong. This is
the weakest stage: three wiring defects are source-verified.

## Evidence matrix

| Claim | Source symbol / location | Class | Gate |
|---|---|---|---|
| `mulch` and `terminate_cover` are real work-order operations | `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` (16-39) | source-verified | Exposed |
| `terminate_cover` reached via `terminate_crop` tool (phase M/A/E) | `tools/registry/field-work.ts:334-344`; `tools/registry-work-orders.ts#createTerminateWorkOrder` (1412-1447) | source-verified | Exposed / Reachable |
| `mulch` reachable only through generic `start_work_order operation=mulch` | `tools/registry/scheduler.ts#start_work_order` (269-285) | source-verified | Reachable |
| Capability gate checks **fleet-wide** capability, not the bound machine's own capability for mulch/terminate | `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (107-140) | source-verified | Effective — **MUL-001** |
| Power/capability configure gate only active when caller passes `attachmentId` | `engine/machinery.ts#checkMachineConfigure` (463-524); `tools/registry-work-order-activation.ts#resolveMachineBinding` (852-862) | source-verified | Effective — **MUL-002** |
| Attach 0.5 h and travel 8 kph computed, but only distance accrues | `machinery.ts#ATTACH_SWITCH_HOURS/#SWITCH_TRAVEL_KMH` (431,436); `machinery-configure.ts:366-390`; activation `643-652` | source-verified | Effective — **MUL-007** |
| Capacity uses `machineWorkRateFactor(condition)` | `engine/scheduler/index.ts:594-602` | source-verified | Effective |
| Width/speed are caller arguments (defaults 6 m / 6 kph), not catalog 4.6 m / 8 ac/h | `tools/registry-work-orders.ts:316-320` | source-verified | Effective — **MUL-003** |
| Grounding and delivery gate binding | `machine-capability.ts:74-104`; `capacity.ts:87-93` | source-verified | Reachable |
| Operator skill/specialty gate (`mulch: machine_operator`) | `scheduler/index.ts:SPECIALTY_FOR_OPERATION` (209-228), `operatorQualifiedForOperation` (239-264) | source-verified | Reachable |
| Double-booking prevented via `boundMachineIds` | `engine/scheduler/work-orders.ts#boundMachineIds`; used at `machinery.ts:541, auction.ts:51` | source-verified | Settled |

## Full trace

- **Public tool/action + exact schema.**
  - `start_work_order` (`domain: scheduler`, `action: start`, phase `M/A/E`),
    generated closed schema includes `operation`, `implementWidthM`, `speedKmh`,
    `fieldId`, `machineId`, `attachmentId`.
  - `terminate_crop` (`domain: field_work`, `action: terminate`, phase `M/A/E`),
    requires a standing crop; creates `terminate_cover` with
    `effectData: {kind:'terminate_crop'}`.
  - `activate_work_order` (`tools/registry/scheduler.ts:289-...`) binds machine
    and operator; `configure_machine` (`machinery-configure.ts:19-425`) can
    pre-stamp the attachment.
- **Registration / availability predicate.** All entries are in
  `TOOL_REGISTRY` once (`registry.ts:169`, name index 432-441); `get_action_capacity`
  and `start_work_order` are phase-gated `M/A/E`, so availability requires an
  interactive phase. No hidden opening-state flag is required.
- **Handler.** `createOperationWorkOrder` (`registry-work-orders.ts:184-...`)
  validates field, acreage, geometry; `machineCapabilityVerdict` runs at
  activation and auto-dispatch; `resolveMachineBinding` validates an explicitly
  supplied attachment/header; `configure_machine.invoke` stamps the pairing.
- **Engine mutation.** Work order stored with `areaRateAcH` from the caller's
  geometry (`work-orders.ts:445`); scheduler advances it with
  `productiveHours = hours * machineWorkRateFactor(condition) * (1 - slip) *
  ownerFactor` (`scheduler/index.ts:594-602`); costs posted at
  `scheduler/index.ts:1579-1585` and wear at 1597-1600.
- **Scheduler / Night caller.** `createSchedulerSystem#runScheduler`
  (`scheduler/index.ts`) dispatches queued orders each interactive phase; the
  machinery Night pass handles breakdown and service (stage 7). Zoned
  `mulch`/`terminate_cover` completions are committed per zone and the
  whole-field completion is skipped to avoid double-counting
  (`scheduler/index.ts:1611-1629`).
- **Persisted state + invariants.** `WorkOrderState.machineId/operatorId` must
  both be set (`invariants.ts:462-465`); bound machine ids are unique
  (`invariants.ts:842`). Machine `attachmentId`/`configure.attachmentId` is
  persisted but **not** consulted for mulch/terminate capability.
- **Observation / alert.** `get_action_capacity` reports bound vs schedulable
  machines (`tools/registry/scheduler.ts:245-251`); observations surface
  `paused_operator`/`paused_weather` orders with enabling tools
  (`observe.ts#buildObservation`, `observe-alerts.ts:1499-1517`).
- **Ledger / NAV settlement.** Fuel and wear costs post through
  `postWorkOrderCosts` (`scheduler/index.ts:1579`); no sale at this stage.
- **Exact symbols:** `WORK_ORDER_OPERATIONS`, `createOperationWorkOrder`,
  `createTerminateWorkOrder`, `start_work_order`, `activate_work_order`,
  `checkMachineConfigure`, `resolveMachineBinding`, `machineCapabilityVerdict`,
  `operatorQualifiedForOperation`, `machineWorkRateFactor`, `boundMachineIds`.
- **Evidence class:** source-verified throughout.

## Gate results

Exposed PASS · Reachable PASS (with operator/ground gates) · Executed **FAIL for
machine identity** (MUL-001/002) · Effective **FAIL for capacity** (MUL-003) ·
Observable PARTIAL (MUL-007 uncharged time) · Settled PASS for costs · Repeatable
PARTIAL.

**Stage verdict: partially functional.** Findings MUL-001, MUL-002, MUL-003,
MUL-007.
