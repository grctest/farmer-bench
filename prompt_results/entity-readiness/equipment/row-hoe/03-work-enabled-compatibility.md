# Stage 3 — Work enabled and compatibility

**Stage verdict: Fully functional.** Evidence classes: `source-verified` (registry, engine, scheduler), `committed-artifact` (catalog power/width). No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `configure_machine`, `start_work_order`/`activate_operation_work_order` registered once, provider-visible, exact schemas. |
| Reachable | PASS | `weed` is in `EQUIPMENT_OPERATIONS` and `WORK_ORDER_OPERATIONS`; catalog supplies `required_power_hp` and `working_width_m`; capacity/operator gates bind or queue. |
| Executed | PASS | `checkMachineConfigure` + `machineCapabilityVerdict` + scheduler dispatch are live callers. |
| Effective | PASS | Pairing, switch time, rate factor and capacity mutate the order and machine; wrong unit refused. |
| Observable and recoverable | PASS | `IMPLEMENT_INCOMPATIBLE`, `NO_OPERATOR`, `MACHINE_GROUNDED`, `MACHINE_NOT_DELIVERED`, `OPERATOR_EXHAUSTED`, `phase_capacity` queue hints. |
| Settled and durable | PASS | Fuel/wear ledger posts on completion; post-call invariants hold. |
| Repeatable and economical | NOT RE-PROBED | Static only. |

## Complete trace

| Element | Value / source |
|---|---|
| Public tool / action | `configure_machine` (`registry/machinery-configure.ts#configureMachineToolEntry`); `start_work_order` / `activate_operation_work_order` (`registry-work-order-activation.ts#activateOperationWorkOrder`). |
| Schema | `resolveFleetBinding` resolves owned fleet/attachment; `checkMachineConfigure` input admits power, capability, switch and loader fields. |
| Registration / availability | `providerVisibleTools()`; `machineCapabilityVerdict` (`scheduler/machine-capability.ts`) is the single shared verdict for tool activation and scheduler dispatch (`scheduler.md#Activation parity`). |
| Handler | `checkMachineConfigure` (engine/machinery.ts:849) gates `powerHp < requiredPowerHp`, `!implementCapabilities.includes(operation)`, combine-header mount, loader attachment/overload; returns `switchHours`, `switchKm`. |
| Engine mutation | `configure` stamped on machine; work order binds `machineId`, `operatorId`, `configuredAttachmentId`, `areaRateAcH`. |
| Scheduler / Night | `createSchedulerSystem` → `runScheduler` → `operatorQualifiedForOperation` (certification, fatigue ≥90, skill floor, shift cap) and `selectNextQueuedOrder`; `runTick` calls scheduler before machinery. |
| Persisted state / invariants | `state.workOrders[]`, machine `configure`, `state.labour.workers`; `assertStateInvariants` after invoke/tick. |
| Observation / alert | `get_machinery_status`, `get_action_capacity` (`capacityTruthView`, `governingConstraint`), `weightKg`/`implementWidthM` published. |
| Ledger / NAV settlement | Attach/switch time charges the active order; scheduler posts fuel + wear; no free capacity from caller attestations (`CALLER_ATTESTATION_ARG_KEYS`). |

## Entity-specific checks (all source-verified)

- `weed` is a genuine work order: `WORK_ORDER_OPERATIONS` includes `weed`; `checkMachineConfigure` rejects an implement whose `capabilities` omit `weed` with `IMPLEMENT_INCOMPATIBLE`.
- **Compatible 75 hp tractor + 6.1 m hoe:** `assertNoOrphanImplements` guarantees a tractor with `power_hp >= 75` exists; `checkMachineConfigure` refuses `powerHp < 75`. An unmatched unit is refused before work.
- **Attach 0.5 h / travel 8 kph:** `ATTACH_SWITCH_HOURS = 0.5`, `SWITCH_TRAVEL_KMH = 8` (machinery.ts:778/783); `checkMachineConfigure` returns `switchHours`/`switchKm` from these constants, charged to the bound active order.
- **Skilled operator, crew hours, row fit:** `operatorQualifiedForOperation` applies certification/fatigue/skill/shift-cap gates; hired hands need `FIELD_WORK_MIN_SKILL = 0.5`; owner hours bounded at 10 h sustainable/12 h cap; `resolveOperationSeams` resolves `row_hoe`/`hoe` as the weed tool. Insufficient crew queues rather than charging a `proposed` order (`scheduler.md#Crew capacity caveat`).
- **Capacity follows width/speed/condition:** `registry-work-orders.ts:625–707` uses catalog `working_width_m = 6.1` (caller geometry echoed as `ignoredArgs`), `working_speed_kph = null → PUBLISHED_WORK_SPEED_KMH = 6`, `acres_per_hour = null → areaRateAcH` from width/speed; `scheduler/index.ts:1111` multiplies productive hours by `machineWorkRateFactor(condition)`.
- **No double-booking:** `resolveFleetBinding` refuses grounded/out-of-service/laid-up/lease-expired/undelivered/overdue units; `machineCapabilityVerdict` binds only by catalog capability; `capacityResourcesForState` derives machines from the serviceable delivered fleet. A hoe leased out, grounded or laid up cannot be bound to a second live order.

## Resolved since prior audit

- `COMMON-03` alias and post-call invariants: resolved (`normalizeToolArgKeys` + `dispatcher.ts#assertStateInvariants`).
- Activation-parity gate (`scheduler.md#Activation parity`): the shared `machineCapabilityVerdict` is passed into `activateWorkOrder` via `ActivateWorkOrderOptions`.

## Findings

None stage-specific.

Back to the [pack index](README.md).
