# Stage 2 — Best and worst working conditions and assignment

**Gate result: Exposed PASS · Reachable PASS · Executed PARTIAL · Effective PARTIAL · Observable PASS · Settled PASS · Repeatable PARTIAL.**

The assignment path reads machine condition, header scope, weather/trafficability, worker fatigue and injury before binding. Good conditions are simulated; bad conditions are mostly rejected at bind. The material defect is that a machine which crosses the condition-40 grounding threshold **after** it is bound keeps working: the active-order loop never re-checks `machineGrounded`. Fuel reserve and cold start act *after* work rather than blocking it, and a laid-up machine is not blocked from work. All claims below are **source-verified**.

## Public tool / action and schema

| Public entry | Domain / phase | Registration & availability | Schema surface |
|---|---|---|---|
| `start_work_order` (`tools/registry/scheduler.ts:272`, action `start`) + `activate_work_order` (`scheduler.ts:291`, action `activate`) | `scheduler`, `M/A/E` | `schedulerToolEntries` at `registry.ts:133`; `activate_work_order` inputSchema requires `workOrderId` with alias set `workOrderId`/`work_order_id`/`id`/`orderId` (`scheduler.ts:100-110`) | Generated fallback key `activate_work_order` includes `machineId`/`machine_id`, `operatorId`/`operator`, `headerId`, `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `attachmentId`, `fieldId`, `trafficOverride`-adjacent keys |
| `get_action_capacity` (`scheduler.ts:170`) | `scheduler`, read-only | same group | derived slots from hands + serviceable fleet |
| `refuel` (`tools/registry/machinery-logistics.ts:185`), `configure_machine` (`machinery-configure.ts:19`), `repair_machine` (`machinery-repair.ts:33`), `lay_up_machine` (`machinery-logistics.ts:708`) | `machinery`, `M/A/E` | spread into `machineryToolEntries` (`tools/registry/machinery.ts:71-75,679,841,1506-1507`) | fallback keys cover `machineId`, `litres`/`fuelLitres`, `headerId`, `cancellationPct`, etc. |
| `get_machinery_status` (`tools/registry/machinery.ts:184`) | `machinery`, read-only | machinery group | publishes condition, `fuelTankL`, `laidUp`, `coldStartRiskPct` |

`validateToolArgs` (`runner/tool-validation.ts:39`) applies the closed schema before the handler; aliases normalized at the invoke boundary (`tools/registry-types.ts#normalizeToolArgKeys`).

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Bind-time machine gate: out-of-service, grounded <40, not-yet-delivered | `engine/scheduler/machine-capability.ts:74-104` (`machineCapabilityVerdict`); `tools/registry-work-order-activation.ts:113-141` | source-verified |
| Harvest header crop-scope gate at bind | `engine/scheduler/machine-capability.ts:142-218` (`headerCoversCrop`, `headerCompatibilityForCrop`) | source-verified |
| Trafficability gate with optional priced `trafficOverride` | `engine/scheduler/index.ts:549-565,722-729`; `work-orders.ts#WorkOrderEffectData` | source-verified |
| Operator fatigue/injury re-checked at bind and each tick | `tools/registry-work-order-activation.ts:193-215`; `engine/scheduler/index.ts:481-547` | source-verified |
| Active-order machine check only tests `condition <= 0 || outOfService` — **not grounding** | `engine/scheduler/index.ts:567-586` | source-verified |
| Condition decays through use; grounded predicate is `condition < 40` | `engine/machinery.ts:175-198` (`applyMachineWear`), `:332` (`GROUNDED_CONDITION`), `:401-403` (`machineGrounded`) | source-verified |
| Grounded machines are excluded from *new* capacity slots | `engine/scheduler/capacity.ts:65,91` | source-verified |
| Fuel reserve burns from above 5 L, pauses an active order when dry | `engine/machinery.ts:819,912-932`; `engine/machinery-system.ts:243-258,276-288` | source-verified |
| Cold start raises breakdown probability and cold-soak condition loss | `engine/machinery-system.ts:181-216,1082-1108` (`coldStartFailureRisk`) | source-verified |
| `laidUp` only protects against cold soak and is observable; it never gates a work order | `engine/machinery-system.ts:1088`; `engine/observe-views.ts:1211`; grep shows no binding check | source-verified |
| No de-lay-up tool exists | `tools/registry/machinery-logistics.ts:705-773` exposes only `lay_up_machine` | source-verified |

## Full trace

1. **Public action:** `start_work_order` creates a proposed order; `activate_work_order` (schema requires `workOrderId`, plus `machineId`, `operatorId`, header/settings) binds resources.
2. **Registration/availability:** as in stage 1; both tools are non-placeholder and phase-gated to interactive phases.
3. **Handler:** `activateOperationWorkOrder` (`tools/registry-work-order-activation.ts:90-884`) resolves machine/operator, checks fatigue/injury, spray/CDL gates, then `machineCapabilityVerdict` (`:562-570`).
4. **Engine mutation:** `reserveWorkOrder` + `activateWorkOrder` stamp `machineId`, `operatorId`, `status: 'active'`; switch time from `resolveMachineBinding` is persisted on the order.
5. **Scheduler / Night caller:** `runScheduler` (`engine/scheduler/index.ts:369`) re-validates operator qualification (`:513-547`), trafficability (`:549-565`) and machine availability (`:567-586`). Night `createSchedulerSystem` (`:1317`) posts fuel/wear and applies wear (`:1548-1610`). `createMachinerySystem` (`machinery-system.ts:155-309`) rolls breakdown/cold/fuel at each tick.
6. **Persisted state + invariants:** bound operator/machine uniqueness at `invariants.ts:842`; active/reserved orders must bind both ids (`invariants.ts:461-466`); `assertStateInvariants` runs at tick end (`scheduler/index.ts:884`).
7. **Observation / alert:** observe machine view publishes condition, hours-to-service, `machineServiceDue`, fuel, `laidUp` (`observe-views.ts:1019-1044,1211`); `MACHINE_BREAKDOWN` alert names `repair_machine` (`observe-alerts.ts:1499`); fuel reserve alert `FUEL_RESERVE_LOW` (`machinery.ts:877`).
8. **Ledger / NAV settlement:** `postWorkOrderCosts` (`scheduler/index.ts:1212-1254`) posts fuel and wear to `fuel`/`repairs`/`cash`; resale NAV follows condition through `withRecomputedResale` (`machinery.ts:187`) and `scoreFarmRun` machinery bucket (`scoring.ts:461`).

## Gaps carried to `findings-and-fixes.md`

- `F-02` — grounded machine continues already-bound work (mid-order condition <40 never pauses).
- `F-12` — fuel-dry and cold-start stalls are post-hoc; no pre-binding fuel check; no `unlay_machine` recovery tool.
- `F-01` (carried) — bad-condition assignment is otherwise rejected, but the qualification gate behind it is optional.
