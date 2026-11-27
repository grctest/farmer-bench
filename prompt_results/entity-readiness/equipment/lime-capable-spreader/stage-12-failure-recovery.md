# Stage 12 — Failure modes and recovery (Lime-capable spreader)

**Verdict:** Partially functional (source-only verification)  
**Persona / evidence basis:** Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

## Scope

Guard codes and non-destructive returns are source-verified; no failure probe was executed.

Traceable guards: seven-day lead not cleared (`MACHINE_NOT_DELIVERED`), `LEAD_TIME_EXCEEDS_HORIZON`, `FACTORY_OPTION_CAPABILITY_MISMATCH` (kit without `fertilize`), `VALIDATION_ERROR` for a `fertilize` order without a `lime_soil`/`fertilize_soil` plan (`registry-work-orders.ts:513-524`), `CROP_SCOPE_MISMATCH`, mud/frost pause, `MACHINE_GROUNDED`, `DUE_SERVICE`, cold start, rejected quote/sale.

## Evidence matrix

| Gate | Evidence class | Exact source symbol | Observation | Verdict |
|---|---|---|---|---|
| Specific rejections | source-verified | tool-codes.ts#TOOL_RESULT_CODES; handlers cited in analysis | Each guard returns an unchanged state with a specific code and, where modelled, an enabling tool. | Pass |
| No mint / no half-apply | source-verified | effects.ts:115; ledger.ts#postLedgerEntry (141-180) | Balanced postings only; work-order pauses do not settle partial production. | Pass |
| Invariants | source-verified | engine/tick.ts:103; effects.ts:115 | Asserted at effect and tick boundaries; not per tool handler (COMMON-09). | Pass (with COMMON-09) |
| Retry | source-verified | runner/dispatcher.ts#invokeTool (832-870) | Idempotency cache returns the cached result for identical calls; guards are non-destructive. | Pass |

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

Traceable guards: seven-day lead not cleared (`MACHINE_NOT_DELIVERED`), `LEAD_TIME_EXCEEDS_HORIZON`, `FACTORY_OPTION_CAPABILITY_MISMATCH` (kit without `fertilize`), `VALIDATION_ERROR` for a `fertilize` order without a `lime_soil`/`fertilize_soil` plan (`registry-work-orders.ts:513-524`), `CROP_SCOPE_MISMATCH`, mud/frost pause, `MACHINE_GROUNDED`, `DUE_SERVICE`, cold start, rejected quote/sale.

## Findings for this stage

No stage-specific finding. All applicable gates are source-verified with no drift from the prompt claim.
