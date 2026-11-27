# Stage 10 — Interaction with the crop and enterprise served (Lime-capable spreader)

**Verdict:** Partially functional (no hopper capacity / no sufficiency gate)  
**Persona / evidence basis:** Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

## Scope

The entity-specific chain is documented below with exact symbols.

`applyLimeWorkOrder` (`crop-operations.ts:377-470`) calls `applyLime` (`src/farmbench/engine/soil.ts:672-685`, pH moves toward 6.8), posts the lime inventory value to the ledger and stamps `field.lime` status (`applied_pending_incorporation` unless an incorporation pass is planned; a till pass later moves it to `incorporated`, `crop-operations.ts:1435-1467`). `phQualityFactor` (`soil.ts:690-697`) then changes crop quality, and settlement reads `limeStaleStatus` (`crop-completion.ts:1756-1773`).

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
- **Entity identity:** `lime_capable_spreader` ('Lime-capable spreader'), spreader / T1, 75 hp, 12.2 m, (catalog publishes no ac/h), capabilities `fertilize`, crop scope (no crop scope published); prices 2,400,000¢ / 1,260,000¢ / 54,000¢ and 7 days lead (source-verified from `catalog/data/equipment.json`).

## Entity-specific analysis

`applyLimeWorkOrder` (`crop-operations.ts:377-470`) calls `applyLime` (`src/farmbench/engine/soil.ts:672-685`, pH moves toward 6.8), posts the lime inventory value to the ledger and stamps `field.lime` status (`applied_pending_incorporation` unless an incorporation pass is planned; a till pass later moves it to `incorporated`, `crop-operations.ts:1435-1467`). `phQualityFactor` (`soil.ts:690-697`) then changes crop quality, and settlement reads `limeStaleStatus` (`crop-completion.ts:1756-1773`).

## Findings for this stage

#### LIME-01 — The advertised 400 kg 'hopper capacity' is actually a weight stamp [High]

Evidence class: source-verified. `lime_spreader_kit.weightKg = 400` (`machinery.ts:972-977`) feeds `factoryOptionsAdjustments` and the planting-compaction/fuel-weight seams (`machinery.ts:1029-1039, 1048-1065`); no per-order lime tonnage cap reads it. `applyLimeWorkOrder` debits whatever `effectData.tonsPerAcre × order.acres` demands (`crop-operations.ts:390-419`), bounded only by on-hand inventory.

**Fix:** Add a `limeHopperCapacityKg` stamp on the kitted spreader and a `SPREADER_CAPACITY_EXCEEDED` refusal in the lime work-order path (`registry-work-orders.ts:513-524`), or retitle the option as ballast weight.

**Positive regression:** A 12.2 m pass requiring 500 kg with a 400 kg cap is refused with an enabling tool.

**Negative regression:** A 400 kg or smaller pass is accepted and debits the exact on-hand tonnes.

#### LIME-02 — Stale-lime and pH-sufficiency status are published but not a hard booking gate [Medium]

Evidence class: source-verified. `buildObservation` reports `limeStatus`/`limeStale` (`observe.ts:769, 809`) and settlement reads `limeStaleStatus` (`crop-completion.ts:1756-1773`), but `createOperationWorkOrder` only requires a `lime_soil`/`fertilize_soil` plan (`registry-work-orders.ts:513-524`); stale lime or an already-sufficient pH is not refused.

**Fix:** Add an agronomic-window check in `createOperationWorkOrder` for `lime_soil` that refuses a sufficient-pH field or stale lime with an explicit code and enabling tool.

**Positive regression:** pH 5.2 with fresh lime → order accepted; pH 6.8 with stale lime → refused.

**Negative regression:** A refused order leaves inventory, pH and cash unchanged.

