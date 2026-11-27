# Stage 12 — Failure modes and recovery (Stone picker)

**Verdict:** Partially functional (source-only verification)  
**Persona / evidence basis:** Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

## Scope

Guard codes and non-destructive returns are source-verified; no failure probe was executed.

Guard probes specified by the prompt and traceable in source: `BELOW_STONE_CEILING`, `FROZEN_GROUND`, `MACHINE_GROUNDED`, `MACHINE_LAID_UP`, `DUE_SERVICE`, `FUEL_RESERVE_INSUFFICIENT`, `TIER_NOT_QUALIFIED` (T2/T3 only), `INSUFFICIENT_CASH`, `LEAD_TIME_EXCEEDS_HORIZON` (no lead here), cold start, rejected repair quote/sale. All are non-destructive returns of the unchanged `state` with a specific code.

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
- **Entity identity:** `stone_picker` ('Stone picker'), stone_picker / T1, 75 hp, 2.4 m, 3 ac/h, capabilities `stone_pick`, crop scope (no crop scope published); prices 1,500,000¢ / 787,500¢ / 33,750¢ and 0 days lead (source-verified from `catalog/data/equipment.json`).

## Entity-specific analysis

Guard probes specified by the prompt and traceable in source: `BELOW_STONE_CEILING`, `FROZEN_GROUND`, `MACHINE_GROUNDED`, `MACHINE_LAID_UP`, `DUE_SERVICE`, `FUEL_RESERVE_INSUFFICIENT`, `TIER_NOT_QUALIFIED` (T2/T3 only), `INSUFFICIENT_CASH`, `LEAD_TIME_EXCEEDS_HORIZON` (no lead here), cold start, rejected repair quote/sale. All are non-destructive returns of the unchanged `state` with a specific code.

## Findings for this stage

#### STONE-02 — Below-ceiling refusal is skipped when `stoneLoad` is undefined [Medium]

Evidence class: source-verified. `createOperationWorkOrder` guards `stone_pick` only when `field.stoneLoad !== undefined` (`registry-work-orders.ts:351`). `applyFieldOperationCompletion` then computes `Math.max(0, min(3, load ?? 0) - 1)` (`crop-operations.ts:1521`) and still tramples a young stand, so a field with no stone seam can take a consequence-free pass.

**Fix:** Refuse `stone_pick` when `field.stoneLoad === undefined` or `<= stoneCeilingByCrop(...)`, with a `BELOW_STONE_CEILING` code and enabling tool.

**Positive regression:** Pick a field with load 3 and potato ceiling 2 → allowed; load 2 or undefined → refused.

**Negative regression:** A mature stand on an above-ceiling field loses exactly one stone class and no yield potential.

