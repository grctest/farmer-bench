# Stage 10 — Interaction with the crop and enterprise served (Forage cutter/mower)

**Verdict:** Fully functional (early-cut/rain/cover settlement source-verified)  
**Persona / evidence basis:** Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

## Scope

The entity-specific chain is documented below with exact symbols.

`applyCropWorkOrderCompletion`/`applyFieldOperationCompletion` route mow/rake to `src/farmbench/engine/forage.ts:959-981`, `terminate_cover` to `terminateIntercrop` (`src/farmbench/engine/intercropping.ts:390-425`) via `crop-operations.ts:1227-1248`. `baleForage` (`forage.ts:650-832`) prices with `foragePriceFactor` (`src/farmbench/engine/harvest.ts:471-484`): day-0 dry cut = `FORAGE_EARLY_PREMIUM = 1.08` (line 463), 1.5%/day delay to a 0.75 floor, rained-on windrow ×0.85.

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
- **Entity identity:** `forage_cutter` ('Forage cutter/mower'), mower / T1, 75 hp, 4.6 m, 5.5 ac/h, capabilities `harvest`, `terminate_cover`, `mow_forage`, `rake_forage`, crop scope `[alfalfa, cover_mix]`; prices 1,200,000¢ / 630,000¢ / 27,000¢ and 7 days lead (source-verified from `catalog/data/equipment.json`).

## Entity-specific analysis

`applyCropWorkOrderCompletion`/`applyFieldOperationCompletion` route mow/rake to `src/farmbench/engine/forage.ts:959-981`, `terminate_cover` to `terminateIntercrop` (`src/farmbench/engine/intercropping.ts:390-425`) via `crop-operations.ts:1227-1248`. `baleForage` (`forage.ts:650-832`) prices with `foragePriceFactor` (`src/farmbench/engine/harvest.ts:471-484`): day-0 dry cut = `FORAGE_EARLY_PREMIUM = 1.08` (line 463), 1.5%/day delay to a 0.75 floor, rained-on windrow ×0.85.

## Findings for this stage

#### FORAGE-02 — Mower calibration consequence applies to `mow_forage` but not `rake_forage` [Low]

Evidence class: source-verified. `applyCalibrationConsequences` (`machinery-system.ts:1077-1100`) checks `order.operation === 'mow_forage'` before reducing windrow quality. `rake_forage` (`forage.ts:977-981`) only adds 2 quality points and is not calibrated.

**Fix:** Either extend the calibration branch to `rake_forage` or document that the windrow-width setting affects the cut only.

**Positive regression:** An overdue mower cut lowers windrow quality; a calibrated cut does not.

**Negative regression:** Raking an existing windrow never changes its rain-hit count or early-cut timestamp.

