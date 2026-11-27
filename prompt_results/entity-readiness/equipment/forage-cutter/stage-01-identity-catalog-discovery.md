# Stage 01 — Identity, catalog and discovery (Forage cutter/mower)

**Verdict:** Fully functional (source-verified)  
**Persona / evidence basis:** Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

## Scope

`parseEquipmentCatalog` validates the single row, rejects duplicate ids and orphan implements, and `machineryToolEntries` publishes the catalog through `get_machinery_status`. All prompt literals were checked against the shipped JSON and match exactly.



## Evidence matrix

| Gate | Evidence class | Exact source symbol | Observation | Verdict |
|---|---|---|---|---|
| Exposed | source-verified | catalog/equipment.ts#parseEquipmentCatalog (177-210); tools/registry/machinery.ts#machineryToolEntries (690) | One catalog entry; no duplicate ID; `parseEquipmentCatalog` throws on duplicate IDs (185-187) and on orphan implements (248-266). | Pass |
| Reachable | source-verified | tools/registry.ts#providerVisibleTools (736); #availableToolsForState (714) | Non-placeholder tool visible to providers; no active-domain gate on machinery tools. | Pass |
| Executed | source-verified | catalog/data/equipment.json; catalog/equipment.ts#EQUIPMENT_OPERATIONS (8-30) | All catalog literals and capabilities match the prompt exactly; operation is a real enum member. | Pass |
| Effective / Settled | source-verified | tools/registry/machinery.ts#get_machinery_status (694-858) | Status tool publishes `equipmentCatalog` with id/name/kind/tier/lead/prices/capabilities/cropScope. | Pass |
| Observable / repeatable | source-verified | tools/registry.ts#TOOL_BY_NAME (633-640) | Registry asserts unique tool names at construction; no shadow registration. | Pass |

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

No additional entity-specific deviation from the shared machinery chain was found in current source.

## Findings for this stage

No stage-specific finding. All applicable gates are source-verified with no drift from the prompt claim.
