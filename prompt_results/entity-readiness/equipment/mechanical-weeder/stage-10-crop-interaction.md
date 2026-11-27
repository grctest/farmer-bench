# Stage 10 — Interaction with the crop and enterprise served (Mechanical weeder)

**Verdict:** Partially functional (resistance state not moved)  
**Persona / evidence basis:** Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

## Scope

The entity-specific chain is documented below with exact symbols.

`applyFieldOperationCompletion` (`crop-operations.ts:1266-1330`) resolves the tool via `weedToolForOrder`, grades it with `weedToolDecision` (`application-constraints.ts:733`) and timing with `weedPassTimingOutcome` (`application-constraints.ts:875`), then writes `weedSeedbank = mechanicalSeedbankAfter(...)`. A disallowed pass spreads seed and adds `sprayDamage`. Activation refuses a clean field (`WEED_PRESSURE_BELOW_THRESHOLD`, `registry-work-order-activation.ts:846-895`).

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
- **Entity identity:** `mechanical_weeder` ('Mechanical weeder'), weeder / T1, 75 hp, 6.1 m, (catalog publishes no ac/h), capabilities `weed`, crop scope (no crop scope published); prices 900,000¢ / 472,500¢ / 20,250¢ and 0 days lead (source-verified from `catalog/data/equipment.json`).

## Entity-specific analysis

`applyFieldOperationCompletion` (`crop-operations.ts:1266-1330`) resolves the tool via `weedToolForOrder`, grades it with `weedToolDecision` (`application-constraints.ts:733`) and timing with `weedPassTimingOutcome` (`application-constraints.ts:875`), then writes `weedSeedbank = mechanicalSeedbankAfter(...)`. A disallowed pass spreads seed and adds `sprayDamage`. Activation refuses a clean field (`WEED_PRESSURE_BELOW_THRESHOLD`, `registry-work-order-activation.ts:846-895`).

## Findings for this stage

#### WEED-01 — Mechanical weeding does not move a persisted herbicide-resistance state [Medium]

Evidence class: source-verified. `resistanceFactorAfterSpray` (`application-constraints.ts:1527-1548`) and `resistancePenaltyPct` (line 322) only move under a spray path with under-dosing. The `weed` completion branch (`crop-operations.ts:1266-1330`) writes `weedSeedbank` and `sprayDamage` but no `herbicideUsesAvoided`/resistance field, so the 'resistance treadmill' claim is not settled.

**Fix:** Stamp `herbicideUsesAvoided = (field.herbicideUsesAvoided ?? 0) + 1` on `weed` completion and have `scouting`/`resistanceFactorAfterSpray` consume it.

**Positive regression:** Three consecutive mechanical passes lower the scouting-visible resistance pressure by the published step.

**Negative regression:** A herbicide spray after mechanical passes still applies the existing under-dosing resistance increment.

