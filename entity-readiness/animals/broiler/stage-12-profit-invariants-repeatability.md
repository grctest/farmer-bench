# Stage 12 — Profit, invariants and repeatability

**Stage verdict:** Technical support **Partially functional**; economic viability **Not verifiable** (no authorized fixed-seed public-dispatcher probe; no broiler-specific profitability evidence).

## What the stage must do

Reconcile a fixed-seed 365-day broiler year through placement, rations, water, bedding, vet, chores, the single live/processing sale, manure and receivables to NAV — value appearing only at sale; repeat a second batch; guard paths fail safely; `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` confirm the batch and receivable survive the next tick and year boundary; do not infer profitability from the scripted reference or one seed.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Fixed 4-phase clock, 1460 ticks/year, canonical systems, invariant gate | `clock.ts#PHASE_WINDOWS`; `tick.ts:26-106`; `lat.md/tools.md:113` | source-verified, committed-artifact |
| No daily unrealized gain; NAV holds book value until sale | `scoring.ts:387-395`; `zone-observability.ts:304-345` | source-verified |
| Second batch: 12-batch cap, 84-day cycle < 365 d | `poultry.ts:31,22-25` + source arithmetic | source-verified |
| Guard paths: out-of-range, wrong phase, HPAI, withdrawal | `buyLivestock` cap code; `herdDiscipline` phase; `depopulationPlan`; `livestockSaleGate` — all source-verified | source-verified |
| Ledger balanced, lot integers, sale posts once | `invariants.ts:698`; `livestock-sale-gate.ts`; `registry-livestock-sales.ts:911-943` | source-verified |
| Reference year profitable on seed 3, not seeds 1–2 | root `README.md:3-5`, `CHANGELOG.md` | committed-artifact |
| Broiler-specific profitability | none — not re-probed | not verifiable |
| Receivable survives next tick/year via `settleDueCollections`/NAV | `financial-lifecycle.ts#advanceFinancialLifecycles`; `scoring.ts#deferredSaleClawbackCents` | source-verified |

## Full trace

**Public tool / action + schema.** The full broiler tool surface: `buy_livestock`, `manage_poultry`, `manage_livestock` (feed/water/microclimate/treat/sell/report/depopulate), `husbandry_task`, `perform_species_chore`, `manage_predation`, `callVet` via manage_livestock, `sell_product`, `send_to_processing`, `process_livestock`, `apply_manure`, `manage_manure`, `get_herd_status`, `get_species_status`, `get_observation`. Each is one registry entry with generated or hand-written schemas (stages 1–11). `TOOL_REGISTRY`/`TOOL_BY_NAME` enforce uniqueness (`registry.ts:380-441`).

**Registration / availability predicate.** `providerVisibleTools` hides placeholders; `availableToolsForState` filters phase + state + prerequisites (`registry.ts:498-522`). `invokeToolCore` validates args (`dispatcher.ts:1154-1179`), normalizes (`1385-1389`), enforces round budgets/idempotency (`775-846`). Read-only tools callable at Night; mutations rejected with `PHASE_NOT_ALLOWED` (`simulation.md:11`).

**Handler.** Broiler handlers catalogued in stages 1–11. All go through `invokeTool` → handler → state delta → `runTick` invariant gate. `invokeBatch` rolls back transactionally (`tools.md:17`).

**Engine mutation.** `runTick` advances clock, runs the 16 canonical systems including `livestock` (slot 32 of `tick.ts:26-43`), then `assertStateInvariants` (`tick.ts:99-105`). `createLivestockSystem` calls `advanceHerdForTick` per herd (`livestock.ts:510`). Night domain passes run hatchery/layer/predation/species chores (`labor-system.ts:582-614`).

**Scheduler / Night caller.** `createFinanceSystem` composes lifecycle, obligations and lending Night passes (`finance.md:13-17`); `terminalSettlementPosting` runs on forced-liquidation basis only (`scoring.md:19`). No Night path mints broiler sale revenue.

**Persisted state + invariants.** `assertStateInvariants` (`invariants.ts:89`) runs 11 per-domain checks including `assertLivestock`, `assertPoultryState`, `assertPredationState`, manure, and `assertLedgerBalanced` (`:116-118,698`). `stateHash` recomputed from canonical state (`remediation-state.md:13-15`). Snapshots deduplicated by `(run_id, tick, state_hash)`.

**Observation / alert.** `buildObservation` (`observe.ts`) projects herds, alerts, deadlines, opportunities, notices, cash flow, NAV with terminal basis; `herdDecisionProjection` exposes welfare/nutrition/withdrawal/standstill (`observe-alerts.ts:1419-1482`); notice cap retains actionable notices first (`tools.md:24`). `get_profit_levers` catalog publishes enabling tools.

**Ledger / NAV settlement.** `postLedgerEntry` rejects unbalanced postings (`ledger.ts`); every sale/cost path posts balanced entries. `scoreFarmRun` (`scoring.ts`) scores holding vs forced-liquidation bases; `computeDetailedNav` + `reconcileNavBreakdown` keep parts summing to whole; `deferredSaleClawbackCents` discounts receivables; `terminalSettlementPayout` settles terminal cash. `bankruptcyReason` is the shared terminal check.

**Exact source symbols.** `runTick` `tick.ts:80`; `CANONICAL_SYSTEM_ORDER` `:26`; `availableToolsForState` `tools/registry.ts:498`; `invokeToolCore` `runner/dispatcher.ts:881`; `buildObservation` `engine/observe.ts`; `postLedgerEntry` `engine/ledger.ts`; `scoreFarmRun` `engine/scoring.ts`; `assertStateInvariants` `state/invariants.ts:89`; `advanceFinancialLifecycles` `financial-lifecycle.ts`. All `source-verified`.

## Gate detail

- **Exposed / Reachable / Executed / Effective / Observable / Settled / Repeatable (technical):** pass with the stage-1–11 gaps recorded; source-verified only.
- **Economical:** **Not verifiable** — the committed reference baseline (seed 3 profitable, seeds 1–2 unprofitable; `README.md:3-5`) is enterprise-wide and not broiler-specific, and no authorized fixed-seed public-dispatcher probe was run. Per the contract, source-only arithmetic cannot claim runtime success or batch profitability.

## Findings touching this stage

All findings (BR-01..BR-14) aggregate here; see `findings-and-fixes.md`. Specifically BR-02/BR-03/BR-04 are the material technical drifts; no finding asserts a source-proven impossibility of a 63-day finish inside 365 days.
