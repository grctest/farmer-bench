# Stage 10 — Interaction with the crop and enterprise served (Beet defoliator + lifter set)

**Verdict:** Partially functional (co-op contract is a price fallback)  
**Persona / evidence basis:** Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

## Scope

The entity-specific chain is documented below with exact symbols.

`sugarBeetQuality` (`crop-quality.ts:307-340`) grades persisted quality/N/water/delay into 11–21% sugar and 4–20% tare bands (`SUGAR_BEET_QUALITY_BANDS`, lines 237-244). The co-op contract is a settlement factor, not a hard gate: `contractSettlementMode` and `CONTRACT_FALLBACK_FACTOR = 0.8` (`timing-curves.ts:989-1036`) are applied at `crop-completion.ts:1777-1789` (finding BEET-01).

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
- **Entity identity:** `beet_defoliator_lifter` ('Beet defoliator + lifter set'), specialist / T3, 200 hp, 3 m, 2.5 ac/h, capabilities `harvest`, crop scope `[sugar_beet]`; prices 8,500,000¢ / 4,462,500¢ / 191,250¢ and 42 days lead (source-verified from `catalog/data/equipment.json`).

## Entity-specific analysis

`sugarBeetQuality` (`crop-quality.ts:307-340`) grades persisted quality/N/water/delay into 11–21% sugar and 4–20% tare bands (`SUGAR_BEET_QUALITY_BANDS`, lines 237-244). The co-op contract is a settlement factor, not a hard gate: `contractSettlementMode` and `CONTRACT_FALLBACK_FACTOR = 0.8` (`timing-curves.ts:989-1036`) are applied at `crop-completion.ts:1777-1789` (finding BEET-01).

## Findings for this stage

#### BEET-01 — Co-op contract is a price fallback, not a contract-only hard gate [High]

Evidence class: source-verified. `contractSettlementMode`/`CONTRACT_FALLBACK_FACTOR = 0.8` (`timing-curves.ts:989-1036`) are applied in `crop-completion.ts:1777-1789`; the source comment states 'no contract premium, no hard gate'. A beet can be lifted and settled without a signed co-op contract at the 0.8 factor, contradicting the prompt's contract-only gate.

**Fix:** If contract-only is intended, refuse `harvest` on `sugar_beet` when `hasOpenContractForCrop(state,'sugar_beet')` is false, with code `CONTRACT_REQUIRED` and enabling tool `sign_marketing_contract`; otherwise correct the design doc to 'contract premium with spot fallback'.

**Positive regression:** With an open co-op contract the lot settles at the full factor; without one it settles at 0.8 (or is refused if the hard gate is chosen).

**Negative regression:** A refused/no-contract path never creates cash, a receivable or a graded lot.

