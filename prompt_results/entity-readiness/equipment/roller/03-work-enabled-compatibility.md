# 03 — Work enabled and compatibility

**Verdict: Fully functional (source-verified)**

## Evidence matrix

| # | Check | Source symbol | Evidence class | Result |
|---|---|---|---|---|
| 1 | `roll` accepted as an operation | `createOperationWorkOrder` → `WORK_ORDER_OPERATIONS` | source-verified | PASS — `start_work_order` accepts `operation: 'roll'` (the schema carries `operation`) |
| 2 | Roller must be attached; bare tractor refused | `machineCapabilityVerdict` mounted-operation branch; `resolveMachineBinding` `tractorImplement` branch | source-verified | PASS — `IMPLEMENT_INCOMPATIBLE` with `enablingTool: 'configure_machine'` |
| 3 | HP compatibility enforced | `checkMachineConfigure` (power gate) called from `resolveMachineBinding` | source-verified | PASS — requires `powerHp >= requiredPowerHp` (75); `utility_tractor_75` has 75 hp; a small tractor is refused |
| 4 | Missing / unknown power unit refused | `activate_work_order` preflight (`UNKNOWN_ID`, `VALIDATION_ERROR` field `machineId`, `NO_OPERATOR`) | source-verified | PASS |
| 5 | Attach switch hours / travel speed | `checkMachineConfigure` → `ATTACH_SWITCH_HOURS = 0.5`, `SWITCH_TRAVEL_KMH = 8`, `travelSpeedKphFor` | source-verified | PASS — `switchHours`/`switchKm` are returned and stamped on the order (`switchHoursPending`); the field-edge switch is charged before field hours |
| 6 | Operator qualified and crew-hours bound | `activateOperationWorkOrder`, `operatorQualifiedForOperation` (`scheduler/index.ts`) | source-verified | PASS — missing/unavailable operator refused (`NO_OPERATOR`/`OPERATOR_EXHAUSTED`); owner hours counted against the capacity budget |
| 7 | 6.1 m width sets field capacity | `resolveOperationPlan` (`registry-work-orders.ts`) reading `working_width_m: 6.1` from the implement row; `planOperation` (`engine/physics.ts`) | source-verified | PASS — with no `acres_per_hour` published, the plan falls back to width × speed (published work speed 6 kph, 0.8 efficiency); the 6.1 m width drives `areaRateAcH` |
| 8 | Laid-up roller cannot be bound | `machineCapabilityVerdict` (`MACHINE_LAID_UP`, `enablingTool: 'unlay_machine'`), `resolveMachineBinding` attachment laidUp | source-verified | PASS |
| 9 | Grounded roller cannot be bound | `machineCapabilityVerdict` (`MACHINE_OUT_OF_SERVICE`, reason `grounded_until_serviced`) | source-verified | PASS |
| 10 | Roll committed to another field is not double-run | scheduler dispatch `claimedMachineIds` (`scheduler/index.ts`) | source-verified | PASS — a second active order bound to the same unit is queued (`phase_capacity`) on the next dispatch, not progressed |
| 11 | Late post-sowing roll refused at activation | `activateOperationWorkOrder` `roll` branch (`ROLL_WINDOW_CLOSED`, `windowDays: 5`, `enablingTool: 'manage_work_windows'`) | source-verified | PASS |
| 12 | Trafficability gate on booking | `workWindowGateForOrder(state, operation, isTrafficable(field.soil) \|\| trafficOverride)` | source-verified | PASS — refuses untrafficable ground unless `trafficOverride` is set |

## Trace

- **Public tools / actions / schemas.**
  - `start_work_order` (domain `scheduler`, order 10, phase `M/A/E`, `schemaWithExtraArgs`) creates a
    proposed `roll` work order.
  - `activate_work_order` (order 12, phase `M/A/E`) binds a machine + operator, computes the
    capability verdict and calls `activateWorkOrder`.
  - `configure_machine` (order 47.5, phase `M/A/E`) persists an attachment binding.
- **Registration and availability predicate.** `schedulerToolEntries` in `TOOL_REGISTRY`;
  `toolsForPhase('morning'|'afternoon'|'evening')`; no `available`/`prerequisite` predicate.
- **Handlers.** `createOperationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts`),
  `activateOperationWorkOrder` (`src/farmbench/tools/registry-work-order-activation.ts`),
  `configureMachineToolEntry` (`src/farmbench/tools/registry/machinery-configure.ts`).
- **Engine mutation.** `createWorkOrder` appends to `state.workOrders`; activation stamps
  `machineId`, `operatorId`, `configuredAttachmentId`, `switchHoursPending` and sets status
  `active`/`queued`.
- **Scheduler / Night caller.** `createSchedulerSystem` → `runScheduler` dispatches; `advanceWorkOrder`
  makes progress; `zone-commit.ts` commits zoned operations.
- **Persisted state and invariants.** `state.workOrders[]` (`status`, `machineId`, `operatorId`,
  `configuredAttachmentId`, `areaRateAcH`, `switchHoursPending`); `assertStateInvariants` validates
  work-order references.
- **Observation / alert.** `activate_work_order` returns the activation view (`workOrderId`,
  `workOrderStatus`, `enablingTool`); the work-order queue is visible through `get_action_capacity`.
- **Ledger / NAV settlement.** No direct ledger post on booking; fuel/wear post at the tick that
  progresses the order (see 06/07).
- **Exact source symbols.** `src/farmbench/engine/machinery.ts#checkMachineConfigure`,
  `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`,
  `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`,
  `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`,
  `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder`,
  `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`.
- **Evidence class:** `source-verified`; `tests/unit/entity-readiness/equipment-roller.test.ts`
  (R-03/R-12) covers the attached 75 hp binding, bare-tractor refusal and window refusal
  (`committed-artifact`).

## Findings raised

None.
