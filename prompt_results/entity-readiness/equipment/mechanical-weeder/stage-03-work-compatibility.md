# Stage 3 — Work enabled and compatibility

**Gate result: Partially functional** (source-verified). The `weed` work order, configure check and bind/queue paths exist, but the binding gate does not require the owned weeder and the attach/travel time is not fully charged.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `weed` is a real work order | `start_work_order` handler (`tools/registry/scheduler.ts:272-288`) calls `createOperationWorkOrder`, which accepts any `WORK_ORDER_OPERATIONS` member (`tools/registry-work-orders.ts#createOperationWorkOrder`, 184-199; `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`, 17-37) | SV |
| Compatible 75 hp tractor admitted / unmatched unit rejected | `checkMachineConfigure` (`engine/machinery.ts#checkMachineConfigure`, 463-524) returns `IMPLEMENT_INCOMPATIBLE` when `powerHp < requiredPowerHp` or the capability is missing. `configure_machine.invoke` (`tools/registry/machinery-configure.ts:143-160`) supplies tractor `power_hp` and weeder `required_power_hp: 75`/`capabilities: ["weed"]` from the catalog. | SV |
| 0.5 h attach and 8 kph travel accrue against an order | `ATTACH_SWITCH_HOURS = 0.5`, `SWITCH_TRAVEL_KMH = 8` (`machinery.ts:431, 436`); `checkMachineConfigure` returns `switchHours`/`switchKm` (`514-523`); `configure_machine.invoke` adds `switchKm` to a bound active/reserved/paused order's `totalDistanceKm`/`remainingDistanceKm` (`machinery-configure.ts:361-390`) but charges no hours unless an order is bound (`plannedOnly: true`, 418-420) → MW-25-07 | SV |
| Operator skill, qualification and crew hours bind or queue | `activate_work_order` → `activateOperationWorkOrder` (`tools/registry-work-order-activation.ts#activateOperationWorkOrder`); qualification via `operatorQualifiedForOperation` (`engine/scheduler/index.ts#operatorQualifiedForOperation`, 239-308); crew slots via `crewSlotsAfterReserves`/`capacityResourcesForState` (`scheduler/index.ts:581-590`; `engine/scheduler/capacity.ts#capacityResourcesForState`, 80-108); capacity shortfall queues with `queueWorkOrder(..., 'phase_capacity')` (`activation.ts:597-608`) | SV |
| Field capacity from width/speed/rate | Order plan uses `numberArg(input, 'implementWidthM', 6)` and `speedKmh, 6` (`registry-work-orders.ts:316-325`), not catalog 6.1 m/8 kph → MW-25-08. `machineWorkRateFactor(machine.condition)` scales productive hours (`scheduler/index.ts:598-602`) on the **bound machine**. | SV |
| No double booking; grounded/leased-out/laid-up cannot be bound | `boundMachineIds(otherOrders)` check at activation (`activation.ts:591-593`) and `MACHINE_BUSY`; `machineGrounded` and `machineDelivered` gates (`engine/scheduler/machine-capability.ts#machineCapabilityVerdict`, 74-104); `machine.outOfService` pause in scheduler (`scheduler/index.ts:567-585`). **But** `machineCapabilityVerdict` builds `fleetCaps` from *all catalog machines* (`machine-capability.ts:107-118`) and only enforces implement capability for `spray`/`harvest` (`122-140`), so a tractor with no weeder attached passes a `weed` order → MW-25-02. Leased-out machines carry `leased: true` and are refused by `list_machine_auction` but no general bind guard exists. | SV |

## Full trace

| Hop | Implementation |
|---|---|
| Public tool / action / schema | `start_work_order` action `start` (`tools/registry/scheduler.ts:272-288`), schema includes `operation`, `fieldId`/`field_id`, `tool`/`implementId`, `implementWidthM`, `speedKmh`, `trafficOverride`, `machine_id`/`machineId`, `operator`/`operatorId` (`input-schema-fallbacks.json` entries for `start_work_order`/`activate_work_order`). `configure_machine` action `configure` with `attachmentId`, `operation`, `options`, `implementWeightKg`, `ballastKg`, `tyrePressureKpa` in its schema. `activate_work_order` action `activate`. |
| Registration / availability predicate | `schedulerToolEntries` and `configureMachineToolEntry` (order 47.5) are spread into `TOOL_REGISTRY`; all are phase `M/A/E`, no state predicate. Capacity is computed from payroll and serviceable fleet (`capacity.ts#capacityResourcesForState`). |
| Handler | `createOperationWorkOrder` (`registry-work-orders.ts:184-199, 316-335`), `configureMachineToolEntry.invoke` (`machinery-configure.ts:28-424`), `activateOperationWorkOrder` (`registry-work-order-activation.ts:60+`). |
| Engine mutation | `createWorkOrder`/`queueWorkOrder`/`activateWorkOrder` (`engine/scheduler/work-orders.ts`); attachment stamp on `machine.attachmentId`/`machine.configure` (`machinery-configure.ts:315-336`); order distance update (`366-390`). |
| Scheduler / Night caller | `createSchedulerSystem` (`scheduler/index.ts:1317+`) → `runScheduler` (`#runScheduler`, 369+), which re-checks qualification/trafficability/grounding each tick (`513-586`), scales hours by `machineWorkRateFactor` (`598-602`), and calls `applyFieldOperationCompletion` on completion (`1623-1629`). Night carry-over/resume in `applyResumeDecisionPlan` (1262+). |
| Persisted state / invariants | `WorkOrderState` carries `machineId`, `operatorId`, `status`, `configuredAttachmentId`, `plan`, coverage; `assertStateInvariants` enforces unique bound machine/operator (`invariants.ts:842-843`) and work-order/machine/operator coupling (`invariants.ts:462-465`). |
| Observation / alert | `buildObservation` publishes queued/paused order counts and `work_order` alerts naming `activate_work_order` (`engine/observe.ts:179-189`; `lat.md/tools.md`); proposed orders carry `workOrderId`/`workOrderStatus`. `get_machinery_status` exposes grounding/service (`machinery.ts:239-300`). |
| Ledger / NAV settlement | `postWorkOrderCosts` posts fuel/wear cash on progress (`scheduler/index.ts#postWorkOrderCosts`, 1212-1260); no attach-hour posting. |
| Source symbols | `machinery.ts#checkMachineConfigure`, `#ATTACH_SWITCH_HOURS`, `#SWITCH_TRAVEL_KMH`; `machinery-configure.ts#configureMachineToolEntry`; `machine-capability.ts#machineCapabilityVerdict`; `scheduler/index.ts#operatorQualifiedForOperation`, `#runScheduler`; `work-orders.ts#WORK_ORDER_OPERATIONS`. |

## Gate assessment

- **Exposed** — pass (one registration each, exact schemas admit tractor attachment and `weed` operation).
- **Reachable** — pass when cash/tractor/operator exist; queue path exists when capacity is short.
- **Executed** — partial: work orders execute, but the weeder implement is not required for `weed` binding (MW-25-02).
- **Effective** — partial: the weeder's own condition does not scale a tractor-bound order (MW-25-08).
- **Observable and recoverable** — pass for busy/grounded order states; queue/resume alerts are published.
- **Settled and durable** — pass in source per work-order idempotency/completion.
- **Repeatable and economical** — not proven; no runtime season was run.

**Evidence class: source-verified.**
