# Stage 10 — Interaction with the crop and enterprise served (Potato harvester (2-row trailed))

**Verdict:** Partially functional (storage gates lot intake, not lift)  
**Persona / evidence basis:** Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

## Scope

The entity-specific chain is documented below with exact symbols.

Harvest settlement (`crop-completion.ts:1728-1775`) calls `potatoCureOutcome` (`crop-quality.ts:123-190`) and applies `stoneBruiseDockagePct` from the persisted field `stoneLoad`. `potatoFieldCureForecast` (`crop-quality.ts:210-228`) publishes the pre-lift grade risk; `potatoBlightQuality` reads persisted pressure.

## Evidence matrix

| Gate | Evidence class | Exact source symbol | Observation | Verdict |
|---|---|---|---|---|
| Executed | source-verified | crop-completion.ts#applyCropWorkOrderCompletion (2633); crop-operations.ts#applyFieldOperationCompletion (1203) | Completion writes persisted field/crop state from stored effectData, never a caller grade label. | Pass |
| Effective | source-verified | machine-specific analysis below | See entity-specific settlement chain in the analysis section. | See analysis |
| Observable | source-verified | observe.ts#buildObservation (738-809) | Before/after risk and enabling tools are disclosed where the field seam exists. | Pass |
| Durable | source-verified | engine/tick.ts#runTick (80-110) | Field/lot mutations persist across phases; invariants asserted on each tick. | Pass |

## Complete trace (registry → dispatcher → engine → Night → observation → ledger → invariants)

- **Public tool / action / schema:** `buy_machine` (`buy`), `lease_machine` (`lease`), `sell_machine` (`sell`), `configure_machine` (`configure`), `repair_machine` (`repair`), `schedule_maintenance`, `lay_up_machine`/`unlay_machine`/`refuel` (`machinery-logistics.ts`), `get_machinery_status` (`status`), plus the entity's work-order tool. Schemas are closed generated fallbacks published by `exportToolSchemas` (`tools/registry.ts:802-820`).
- **Registration / availability:** `TOOL_REGISTRY` (`tools/registry.ts:578-620`), unique-name assertion (633-640), `availableToolsForState` (714-734), `providerVisibleTools` (736-738). Machinery tools have no active-domain prerequisite.
- **Handler → engine mutation:** `invokeToolCore` validates args (`tool-validation.ts`), normalises keys (`registry-types.ts#normalizeToolArgKeys`), then calls `tool.invoke` (`runner/dispatcher.ts:1420-1440`); engine writes are listed per stage above.
- **Scheduler / Night caller:** `createMachinerySystem` (`machinery-system.ts:217-560`) runs on every tick; Night branches at 515-529 call maintenance, lay-up, cold exposure and delivery passes. Work orders execute through `engine/scheduler/index.ts`.
- **Persisted state / invariants:** `FarmState.machinery.machines`, `workOrders`, `fields`, `inventory`, `ledger`; `assertStateInvariants` via `effects.ts:115` and `tick.ts:103`.
- **Observation / alert:** `buildObservation` (`observe.ts:2280`), `get_machinery_status` (`registry/machinery.ts:694-858`), `noticeEnablingTool` (`observe-alerts.ts`).
- **Ledger / NAV settlement:** `postLedgerEntry` (`ledger.ts:141`), `applyEffects` (`effects.ts`), `scoreFarmRun` machinery bucket (`scoring.ts:549-550`, 661-706).
- **Entity identity:** `potato_harvester_2row` ('Potato harvester (2-row trailed)'), specialist / T2, 150 hp, 1.8 m, 2 ac/h, capabilities `harvest`, crop scope `[potato]`; prices 6,800,000¢ / 3,570,000¢ / 153,000¢ and 35 days lead (source-verified from `catalog/data/equipment.json`).

## Entity-specific analysis

Harvest settlement (`crop-completion.ts:1728-1775`) calls `potatoCureOutcome` (`crop-quality.ts:123-190`) and applies `stoneBruiseDockagePct` from the persisted field `stoneLoad`. `potatoFieldCureForecast` (`crop-quality.ts:210-228`) publishes the pre-lift grade risk; `potatoBlightQuality` reads persisted pressure.

## Findings for this stage

#### HARV-02 — Storage capacity gates lot intake, not the lift itself [Medium]

Evidence class: source-verified. `storageCapacityAvailable` (`storage-logistics.ts:371-375`) is consulted by `store_root_crop` and `advanceStoredCropQuality`; `applyCropWorkOrderCompletion` books a graded lot without a pre-lift capacity check. A full store therefore does not block the slow, fuel-consuming lift.

**Fix:** Add a capacity preflight in the harvest work-order path that refuses with `STORAGE_FULL` + enabling tool before the machine is bound.

**Positive regression:** A full store refuses the lift; a freed bin allows it.

**Negative regression:** A refused lift leaves fuel, hours, condition and field state unchanged.

