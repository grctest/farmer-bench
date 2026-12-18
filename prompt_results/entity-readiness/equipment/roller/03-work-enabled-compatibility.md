# Stage 3 — Work enabled and compatibility

**Stage verdict: Fully functional**
**Evidence class: source-verified** (static). No runtime probe was performed; no dispatcher success is claimed.

## Scenario / provenance
Seed / ruleset / opening scenario / horizon: **none used** (source-only). Nominal persona uses the opening `utility_tractor_75` (75 hp) plus an owned/leased roller bound with `configure_machine` and an `order_operation_work_order`/`roll` work order with a skilled operator.

## Requirement
`roll` is a real work-order operation; `checkMachineConfigure` admits a 75 hp tractor + roller, rejects unmatched/missing power; 0.5 h attach and 8 kph travel accrue; operator skill/crew bound or queued with activation path; 6.1 m width sets capacity; no rolling while leased out/laid up/grounded/committed elsewhere.

## Evidence matrix

| Gate | Verdict | Source symbol | Evidence |
|---|---|---|---|
| `roll` work-order op | Pass | `equipment.ts#EQUIPMENT_OPERATIONS` includes `roll`; `machine-capability.ts:565-589` | Mounted-op rule explicitly lists `order.operation === 'roll'`; a bare tractor is refused with `IMPLEMENT_INCOMPATIBLE` / `enablingTool: 'configure_machine'`. |
| Power gate | Pass | `checkMachineConfigure` (`machinery.ts:849-980`), `configureMachineToolEntry` (machinery-configure.ts:345-386) | `powerHp 75 >= requiredPowerHp 75` passes; `powerHp === null` or `<75` → `IMPLEMENT_INCOMPATIBLE` "implement needs 75 hp". Capability check requires `implementCapabilities.includes('roll')`. |
| Attach 0.5 h / travel 8 kph | Pass | `ATTACH_SWITCH_HOURS=0.5` (machinery.ts:778), `SWITCH_TRAVEL_KMH=8` (783), `checkMachineConfigure` switchKm (959-974), configure handler (746-760,848) | `switchHours = 0.5 × attachChanged`; `switchKm = switchHours × travelSpeedKphFor(catalog)` with explicit 8 kph fallback; charged to bound active order and worker hours. |
| Operator / crew gate | Pass | `scheduler/index.ts:323` `FIELD_WORK_MIN_SKILL=0.5`, `labour-ramp.ts#FIELD_WORK_MIN_SKILL` | `if (worker.skill < 0.5) return false`; unqualified hands queue rather than dispatch; specialty/daily-shift caps also apply. |
| Queue activation path | Pass | `registry-work-orders.ts:2683,2701,2756,2778` | Queued orders carry `enablingTool: 'activate_work_order'` / `configure_machine`; `activateOperationWorkOrder` is the real handler; capacity failures stay queued for auto-rebind. |
| 6.1 m real capacity | Pass | `registry-work-orders.ts:616-707` | Implement row resolved from bound equipment id; `working_width_m 6.1` overrides caller `implementWidthM` (echoed as ignored); area rate derived from catalog row. Caller cannot inflate capacity. |
| No roll while laid up / grounded / leased-out / undelivered / committed | Pass | `machine-capability.ts:112-251,611-699` | Refusals: `MACHINE_LAID_UP` (`unlay_machine`), `MACHINE_OUT_OF_SERVICE` grounded (`repair_machine`), `MACHINE_NOT_DELIVERED` lease_expired (`buy_machine`), undelivered, `DUE_SERVICE`, attachment out-of-service/expired; truck double-booking analog for committed units. |

## Complete trace
- **Public tool/action + schema:** `configure_machine` (machinery-configure.ts:145) admits `attachmentId`, `machineId`, `operation`, `headerId`, options; `order_operation_work_order` / `createOperationWorkOrder` (registry-work-orders.ts:822) for `roll`; `activate_work_order` for queued orders.
- **Registration / availability predicate:** `configureMachineToolEntry` in `TOOL_REGISTRY`; phase M/A/E; capacity binding through `resolveFleetBinding` requires an owned, delivered, non-grounded, non-laid-up fleet record.
- **Handler:** `configure_machine` delegates to `checkMachineConfigure`, stamps `attachmentId` on the power unit, and charges switch hours/km to a bound active order.
- **Engine mutation:** machine `attachmentId`/`configure`, work-order `switchHoursPending`, worker `hoursWorked`.
- **Scheduler/Night caller:** `machineCapabilityVerdict` at activation/auto-dispatch; scheduler advances active orders each tick; machinery-system pauses on breakdown/dry/frozen/grounded.
- **Persisted state / invariants:** `state.machinery.machines[].attachmentId`, `state.workOrders[]`, `state.labour.workers[].hoursWorked`; dispatcher asserts invariants post-invoke.
- **Observation / alert:** refusals are specific codes with `enablingTool`; `get_machinery_status` exposes `grounded`, `delivered`, `readyTick`, `hoursUntilService`.
- **Ledger / NAV settlement:** not in this stage (attach hours are time, not cash).
- **Exact source symbols:** `engine/machinery.ts#checkMachineConfigure`, `#ATTACH_SWITCH_HOURS`, `#SWITCH_TRAVEL_KMH`, `#travelSpeedKphFor`; `tools/registry/machinery-configure.ts#configureMachineToolEntry`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `tools/registry-work-orders.ts#createOperationWorkOrder`; `engine/scheduler/index.ts` operator gate; `engine/labour-ramp.ts#FIELD_WORK_MIN_SKILL`.

## Resolved since prior audit
No open prior finding maps here. The power-gate and work-order binding were already source-wired in the historical report and remain so in current source.

## Findings
None at this stage.

Back to the [pack index](README.md).
