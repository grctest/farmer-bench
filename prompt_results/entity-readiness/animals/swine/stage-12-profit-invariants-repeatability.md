# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Not verifiable (runtime).** A fixed-seed dispatcher probe was not authorized, so no claim of a completed 365-day swine season is made. In source, the price/cost seams exist (30000¢/head, catalog feed/water, care wages, processing 74% × 75¢/lb, piglet 5000¢/head, manure 2¢/kg), and ledger/NAV/invariants carry herd state across ticks and the year boundary. Guard paths fail safely in source for over-capacity (only without housing), missing soy, DON hazard, withdrawal sale and dead-animal sale, but the 160-day farrowing interval and 0.4 replacement "memory" are not persisted constraints. Evidence class: `source-verified` for source facts, `committed-artifact` for the whole-farm reference, `runtime-probed` none.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| 365-day / 4-phase / 1,460-tick horizon | source-verified | `clock.ts#PHASE_WINDOWS`; `tick.ts#runTick:80`; `agent-readiness.md:113` | pass |
| Purchases/ration/water/labour/treatment/processing/freight/manure priced into ledger | source-verified | `registry-livestock-sales.ts:1228-1253`; `animal-care.ts:267-272`; `markets.ts:1079-1150`; `manure-storage.ts#haulManure`; `ledger.ts#postLedgerEntry:132` | pass |
| Graded pork/piglets/manure credit in ledger and NAV | source-verified | `market-sale-paths.ts#qualityAdjustedPriceCents`; `scoring.ts:635, 877, 458, 470` | pass when weighed (**SW-04**) |
| Invariants survive next tick / phase / year boundary | source-verified | `invariants.ts#assertStateInvariants:89`; `assertLivestock`; `scoring.ts#scoreFarmRun:813`; `facade.ts#createRun:95` | pass |
| Scoring includes herd asset and condition delta | source-verified | `scoring.ts:387-394, 470, 635`; `zone-observability.ts#livestockNavValueCents` | pass |
| Repeat farrow-to-finish cycle proves 160-day interval / 0.4 replacement / colostrum / disease memory | source-verified | colostrum `livestock-nutrition.ts:362-376` and disease days `livestock-disease.ts:150-167` persist; 160 d and 0.4 have no consumer | partial (**SW-03**) |
| Guard: over-capacity purchase | source-verified | `registry-livestock-sales.ts:1185-1191` (only when no housing) | partial (**SW-01**) |
| Guard: missing soy-meal | source-verified | `evaluateRation:218-230` + `herdDiscipline:203-218` (only when managed) | partial (**SW-05**) |
| Guard: heat wave / ASF lock / withdrawal sale / dead-animal sale | source-verified | `livestock-husbandry.ts:410-427`; `livestock-sale-gate.ts:266-322` | partial (**SW-02/05**) |
| Fixed-seed 365-day run reaches terminal state without harness faults | label: committed-artifact | `README.md:3-5`, `CHANGELOG.md:5-9`, `docs/reference/scripted-year-baseline.json` | not re-probed |

## Public tool / action and exact schema

`buy_livestock`, `manage_livestock`, `manage_water`, `husbandry_task`, `buy_input`, `sell_product`, `send_to_processing`, `apply_manure`, `get_herd_status`, `get_livestock_guide`, `get_observation`, `advance_one_day`/`end_day`/`end_phase`, `reflect`. All are registered once in `TOOL_REGISTRY` (`registry.ts:380-441`); schemas generated from `input-schema-fallbacks.json` and closed at provider view (`registry.ts:586-609`).

## Registration / availability predicate

`availableToolsForState:498-517` filters by phase, `available`, `prerequisite`, `LIVESTOCK_ONLY_TOOLS`; `providerVisibleTools:520` hides placeholders; `exportToolSchemas:586` projects the closed schema; `invokeTool` (`runner/dispatcher.ts:798`) enforces round budgets, bankruptcy gate, `validateToolArgs` (`tool-validation.ts:39`), alias normalization (`registry-types.ts:276`) and idempotency; `invokeBatch` rolls back transactionally.

## Handler

Handlers for every stage are listed in the stage documents; all money/state writes go through `postLedgerEntry` and canonical id helpers (`core/ids.ts#uniqueNoticeId`), with caller price marks ignored (`PRODUCT_PRICE_ARGS`, `REJECTED_PRICE_ARG_KEYS`).

## Engine mutation / scheduler / Night caller

`runTick:80` → `createStandardSystems:157` → ordered systems (clock, scheduler, agronomy, livestock, markets, finance, reporting) → `assertStateInvariants:89`; Night domain passes in `labor-system.ts#runNightDomainPasses` advance health, reproduction, processing, manure and herd-work seams even on owner-only farms (`machinery-labor.md:23`).

## Persisted state + invariants

FarmState aggregate (`state/types.ts`); `assertStateInvariants:89` hub runs ledger/cash equality, unique ids across collections, non-negative safe-integer sweep, then delegates to `assertLivestock` and manure/waste checks; persisted reads re-run invariants (`code-quality-improvements.md:11`).

## Observation / alert

`buildObservation:1669` projects herds, ration, withdrawal/standstill, culls, deadlines, opportunities and alerts; `observe-alerts.ts` publishes enabling tools; `remediation-state.md:19-21` records severity-first prompt truncation preserving critical fields.

## Ledger / NAV settlement

`postLedgerEntry:132` rejects unbalanced postings; `scoreFarmRun:813` uses `computeNav:635` and `forcedLiquidationNav`, with both bases always reported (`scoring.md:7-19`); `terminalSettlementPosting` posts only on forced-liquidation basis (`season/attempt.ts`).

## Exact source symbols

`clock.ts#PHASE_WINDOWS`; `tick.ts#runTick:80`; `systems.ts#createStandardSystems:157`; `facade.ts#createRun:95`; `runner/dispatcher.ts#invokeTool:798`, `#invokeBatch`; `runner/tool-validation.ts#validateToolArgs:39`; `registry.ts#TOOL_REGISTRY:380`, `#availableToolsForState:498`, `#exportToolSchemas:586`; `state/invariants.ts#assertStateInvariants:89`; `ledger.ts#postLedgerEntry:132`; `scoring.ts#scoreFarmRun:813`, `#computeNav:635`; `observe.ts#buildObservation:1669`.

## Gaps

- **No runtime claim.** The whole-farm committed reference is not swine-specific and was not re-probed; neither it nor source arithmetic establishes swine profitability on any seed.
- **SW-03 (High)** — 160-day cycle / replacement policy is not a durable state constraint.
- **SW-01/SW-05 (High/Medium)** — guard paths are conditional on housing/management seams.
