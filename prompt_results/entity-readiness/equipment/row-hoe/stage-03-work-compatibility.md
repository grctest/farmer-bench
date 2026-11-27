# Stage 03 — Work enabled and compatibility (Row hoe)

**Verdict:** Fully functional (source-verified)  
**Persona / evidence basis:** Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

## Scope

Entity-specific activation and crop-scope details are in the analysis below.

`row_hoe` is a distinct catalog id (400,000¢ vs 900,000¢) but shares `kind: 'weeder'`, 75 hp, 6.1 m and `weed`. `weedToolForOrder` (`application-constraints.ts:819-838`) classifies it as `hoe` because its id contains `hoe` and not `weeder`; that drives the row-crop gate `HOE_NON_ROW_CROP` (`registry-work-order-activation.ts:846-870`). `checkMachineConfigure` and `machineCapabilityVerdict` enforce power, capability and mounted-implement rules.

## Evidence matrix

| Gate | Evidence class | Exact source symbol | Observation | Verdict |
|---|---|---|---|---|
| Exposed | source-verified | engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS (16-48); tools/registry/machinery-configure.ts#configureMachineToolEntry (28) | Operation is a work-order kind; configure tool is provider-visible and unique. | Pass |
| Reachable | source-verified | engine/scheduler/machine-capability.ts#machineCapabilityVerdict (98-870) | Bound implement, power, crop scope, delivered/leased/laid-up/grounded/overdue gates all read state/catalog. | Pass |
| Executed | source-verified | machinery.ts#checkMachineConfigure (701-794); machinery-configure.ts:592-626 | 0.5 h attach and 8 kph switch km booked against a live order; rejection consumes nothing. | Pass |
| Effective | source-verified | scheduler/index.ts:945-948; crop-operations.ts#machinePhysicsForOrder (185) | `machineWorkRateFactor(condition)` scales progress; double-booking blocked by `boundMachineIds` work-order guard. | Pass |
| Observable / recoverable | source-verified | registry-work-order-activation.ts:943-970 | Specific codes name enabling tools (`configure_machine`, `refuel`, `scout_field` as applicable). | Pass |

## Complete trace (registry → dispatcher → engine → Night → observation → ledger → invariants)

- **Public tool / action / schema:** `buy_machine` (`buy`), `lease_machine` (`lease`), `sell_machine` (`sell`), `configure_machine` (`configure`), `repair_machine` (`repair`), `schedule_maintenance`, `lay_up_machine`/`unlay_machine`/`refuel` (`machinery-logistics.ts`), `get_machinery_status` (`status`), plus the entity's work-order tool. Schemas are closed generated fallbacks published by `exportToolSchemas` (`tools/registry.ts:802-820`).
- **Registration / availability:** `TOOL_REGISTRY` (`tools/registry.ts:578-620`), unique-name assertion (633-640), `availableToolsForState` (714-734), `providerVisibleTools` (736-738). Machinery tools have no active-domain prerequisite.
- **Handler → engine mutation:** `invokeToolCore` validates args (`tool-validation.ts`), normalises keys (`registry-types.ts#normalizeToolArgKeys`), then calls `tool.invoke` (`runner/dispatcher.ts:1420-1440`); engine writes are listed per stage above.
- **Scheduler / Night caller:** `createMachinerySystem` (`machinery-system.ts:217-560`) runs on every tick; Night branches at 515-529 call maintenance, lay-up, cold exposure and delivery passes. Work orders execute through `engine/scheduler/index.ts`.
- **Persisted state / invariants:** `FarmState.machinery.machines`, `workOrders`, `fields`, `inventory`, `ledger`; `assertStateInvariants` via `effects.ts:115` and `tick.ts:103`.
- **Observation / alert:** `buildObservation` (`observe.ts:2280`), `get_machinery_status` (`registry/machinery.ts:694-858`), `noticeEnablingTool` (`observe-alerts.ts`).
- **Ledger / NAV settlement:** `postLedgerEntry` (`ledger.ts:141`), `applyEffects` (`effects.ts`), `scoreFarmRun` machinery bucket (`scoring.ts:549-550`, 661-706).
- **Entity identity:** `row_hoe` ('Row hoe'), weeder / T1, 75 hp, 6.1 m, (catalog publishes no ac/h), capabilities `weed`, crop scope (no crop scope published); prices 400,000¢ / 210,000¢ / 9,000¢ and 0 days lead (source-verified from `catalog/data/equipment.json`).

## Entity-specific analysis

`row_hoe` is a distinct catalog id (400,000¢ vs 900,000¢) but shares `kind: 'weeder'`, 75 hp, 6.1 m and `weed`. `weedToolForOrder` (`application-constraints.ts:819-838`) classifies it as `hoe` because its id contains `hoe` and not `weeder`; that drives the row-crop gate `HOE_NON_ROW_CROP` (`registry-work-order-activation.ts:846-870`). `checkMachineConfigure` and `machineCapabilityVerdict` enforce power, capability and mounted-implement rules.

## Findings for this stage

No stage-specific finding. All applicable gates are source-verified with no drift from the prompt claim.
