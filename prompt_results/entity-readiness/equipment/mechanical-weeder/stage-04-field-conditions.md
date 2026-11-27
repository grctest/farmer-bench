# Stage 04 — Best and worst field conditions (Mechanical weeder)

**Verdict:** Fully functional (source-verified)  
**Persona / evidence basis:** Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

## Scope

Weather wear bands, condition bands and observation disclosure are source-verified.

`weatherWearMultiplier` 2.5 mud / 1.6 frozen / 1.5 forced (`machinery.ts:152-175`), zero-rate grounding (`machineWorkRateFactor`, lines 286-293), persisted-condition reading and freeze pause (`machinery-system.ts:259-265, 426-435`). `buildObservation` publishes trafficability (`observe.ts:748`); weed pressure is available through scouting/seams, not from `buildObservation`'s field row itself.

## Evidence matrix

| Gate | Evidence class | Exact source symbol | Observation | Verdict |
|---|---|---|---|---|
| Exposed / reachable | source-verified | engine/observe.ts#buildObservation (2280); observe.ts:738-748 | Trafficability, stone/ceiling, lime status and weather disclosed before booking. | Pass |
| Executed | source-verified | machinery.ts#weatherWearMultiplier (152-175); machinery-system.ts:309-382 | 2.5 mud, 1.6 frozen, 1.5 forced; cold-season wearFactor 2 vs 0.5 in season; live per-tick wear. | Pass |
| Effective | source-verified | machinery.ts#machineWorkRateFactor (286-293), #machineGrounded (578-580) | Condition bands and <40 grounding read persisted condition; scheduler applies factor. | Pass |
| Recoverable | source-verified | machinery-system.ts:259-265, 426-435 | Late freeze pauses the order with `FROZEN_GROUND` notice naming `get_field_status`. | Pass |

## Complete trace (registry → dispatcher → engine → Night → observation → ledger → invariants)

- **Public tool / action / schema:** `buy_machine` (`buy`), `lease_machine` (`lease`), `sell_machine` (`sell`), `configure_machine` (`configure`), `repair_machine` (`repair`), `schedule_maintenance`, `lay_up_machine`/`unlay_machine`/`refuel` (`machinery-logistics.ts`), `get_machinery_status` (`status`), plus the entity's work-order tool. Schemas are closed generated fallbacks published by `exportToolSchemas` (`tools/registry.ts:802-820`).
- **Registration / availability:** `TOOL_REGISTRY` (`tools/registry.ts:578-620`), unique-name assertion (633-640), `availableToolsForState` (714-734), `providerVisibleTools` (736-738). Machinery tools have no active-domain prerequisite.
- **Handler → engine mutation:** `invokeToolCore` validates args (`tool-validation.ts`), normalises keys (`registry-types.ts#normalizeToolArgKeys`), then calls `tool.invoke` (`runner/dispatcher.ts:1420-1440`); engine writes are listed per stage above.
- **Scheduler / Night caller:** `createMachinerySystem` (`machinery-system.ts:217-560`) runs on every tick; Night branches at 515-529 call maintenance, lay-up, cold exposure and delivery passes. Work orders execute through `engine/scheduler/index.ts`.
- **Persisted state / invariants:** `FarmState.machinery.machines`, `workOrders`, `fields`, `inventory`, `ledger`; `assertStateInvariants` via `effects.ts:115` and `tick.ts:103`.
- **Observation / alert:** `buildObservation` (`observe.ts:2280`), `get_machinery_status` (`registry/machinery.ts:694-858`), `noticeEnablingTool` (`observe-alerts.ts`).
- **Ledger / NAV settlement:** `postLedgerEntry` (`ledger.ts:141`), `applyEffects` (`effects.ts`), `scoreFarmRun` machinery bucket (`scoring.ts:549-550`, 661-706).
- **Entity identity:** `mechanical_weeder` ('Mechanical weeder'), weeder / T1, 75 hp, 6.1 m, (catalog publishes no ac/h), capabilities `weed`, crop scope (no crop scope published); prices 900,000¢ / 472,500¢ / 20,250¢ and 0 days lead (source-verified from `catalog/data/equipment.json`).

## Entity-specific analysis

`weatherWearMultiplier` 2.5 mud / 1.6 frozen / 1.5 forced (`machinery.ts:152-175`), zero-rate grounding (`machineWorkRateFactor`, lines 286-293), persisted-condition reading and freeze pause (`machinery-system.ts:259-265, 426-435`). `buildObservation` publishes trafficability (`observe.ts:748`); weed pressure is available through scouting/seams, not from `buildObservation`'s field row itself.

## Findings for this stage

No stage-specific finding. All applicable gates are source-verified with no drift from the prompt claim.
