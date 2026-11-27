# Stage 10 — Interaction with the crop and enterprise served (Stone picker)

**Verdict:** Partially functional (stone-load gate skips undefined seam)  
**Persona / evidence basis:** Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

## Scope

The entity-specific chain is documented below with exact symbols.

`applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts:1517-1531`) writes `stoneLoad = max(0, min(3, load) - 1)` and applies a 3% yield-potential trample when a young stand is present. Harvest reads the persisted load: `stoneBruiseDockagePct` and `stoneDockageSensitivityForCrop` in `applyCropWorkOrderCompletion` (`src/farmbench/engine/crop-completion.ts:1735-1744`) and `stoneDamageProbability` (line 2447). `potatoBlightQuality` (`crop-quality.ts:93-96`) reads blight pressure only; stone reaches the forecast through `potatoFieldCureForecast` (`crop-quality.ts:210-228`).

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
- **Entity identity:** `stone_picker` ('Stone picker'), stone_picker / T1, 75 hp, 2.4 m, 3 ac/h, capabilities `stone_pick`, crop scope (no crop scope published); prices 1,500,000¢ / 787,500¢ / 33,750¢ and 0 days lead (source-verified from `catalog/data/equipment.json`).

## Entity-specific analysis

`applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts:1517-1531`) writes `stoneLoad = max(0, min(3, load) - 1)` and applies a 3% yield-potential trample when a young stand is present. Harvest reads the persisted load: `stoneBruiseDockagePct` and `stoneDockageSensitivityForCrop` in `applyCropWorkOrderCompletion` (`src/farmbench/engine/crop-completion.ts:1735-1744`) and `stoneDamageProbability` (line 2447). `potatoBlightQuality` (`crop-quality.ts:93-96`) reads blight pressure only; stone reaches the forecast through `potatoFieldCureForecast` (`crop-quality.ts:210-228`).

## Findings for this stage

#### STONE-01 — Stone affects harvest dockage and damage, not `potatoBlightQuality` itself [Medium]

Evidence class: source-verified. `potatoBlightQuality(pressure)` (`crop-quality.ts:93-96`) is a blight-only curve. Stone is priced by `stoneBruiseDockagePct` at settlement (`crop-completion.ts:1735-1744`) and by `stoneDamageProbability` (line 2447), and folds into the forecast via `potatoFieldCureForecast` (`crop-quality.ts:210-228`). The prompt's direct link to `potatoBlightQuality` is therefore indirect.

**Fix:** Document the indirect path in `lat.md/crops.md`, or add a stone term to `potatoBlightQuality` and update every caller/forecast together.

**Positive regression:** Two fields with identical blight but different stone load settle at different dockage.

**Negative regression:** A cleared field (stone 0) and a stony field with identical blight have identical `potatoBlightQuality` output.

#### STONE-02 — Below-ceiling refusal is skipped when `stoneLoad` is undefined [Medium]

Evidence class: source-verified. `createOperationWorkOrder` guards `stone_pick` only when `field.stoneLoad !== undefined` (`registry-work-orders.ts:351`). `applyFieldOperationCompletion` then computes `Math.max(0, min(3, load ?? 0) - 1)` (`crop-operations.ts:1521`) and still tramples a young stand, so a field with no stone seam can take a consequence-free pass.

**Fix:** Refuse `stone_pick` when `field.stoneLoad === undefined` or `<= stoneCeilingByCrop(...)`, with a `BELOW_STONE_CEILING` code and enabling tool.

**Positive regression:** Pick a field with load 3 and potato ceiling 2 → allowed; load 2 or undefined → refused.

**Negative regression:** A mature stand on an above-ceiling field loses exactly one stone class and no yield potential.

