# Stage 03 — Work enabled and compatibility (Forage cutter/mower)

**Verdict:** Fully functional (source-verified)  
**Persona / evidence basis:** Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

## Scope

Entity-specific activation and crop-scope details are in the analysis below.

All four operations are in `EQUIPMENT_OPERATIONS` (`equipment.ts:8-30`) and `WORK_ORDER_OPERATIONS` (`work-orders.ts:16-48`). `machineCapabilityVerdict` treats `mow_forage`, `rake_forage` and `terminate_cover` as crop-scoped operations and enforces the bound implement's `crop_scope` (`scheduler/machine-capability.ts:386-430`); a corn/soybean/potato mow order is refused with `CROP_SCOPE_MISMATCH`. `headerCoversCrop` is the authority (`machinery.ts:797-802`).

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
- **Entity identity:** `forage_cutter` ('Forage cutter/mower'), mower / T1, 75 hp, 4.6 m, 5.5 ac/h, capabilities `harvest`, `terminate_cover`, `mow_forage`, `rake_forage`, crop scope `[alfalfa, cover_mix]`; prices 1,200,000¢ / 630,000¢ / 27,000¢ and 7 days lead (source-verified from `catalog/data/equipment.json`).

## Entity-specific analysis

All four operations are in `EQUIPMENT_OPERATIONS` (`equipment.ts:8-30`) and `WORK_ORDER_OPERATIONS` (`work-orders.ts:16-48`). `machineCapabilityVerdict` treats `mow_forage`, `rake_forage` and `terminate_cover` as crop-scoped operations and enforces the bound implement's `crop_scope` (`scheduler/machine-capability.ts:386-430`); a corn/soybean/potato mow order is refused with `CROP_SCOPE_MISMATCH`. `headerCoversCrop` is the authority (`machinery.ts:797-802`).

## Findings for this stage

No stage-specific finding. All applicable gates are source-verified with no drift from the prompt claim.
