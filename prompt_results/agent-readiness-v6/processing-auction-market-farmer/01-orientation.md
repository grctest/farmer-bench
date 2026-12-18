# Stage 1 — Orientation (before committing stock)

**Stage verdict: fully functional with one schema-friction caveat (see PA-06).** The agent can ground itself on sale-ready head, withdrawal/quarantine/standstill clocks, remaining processor capacity, transport welfare and weight-class timing using public tools. All claims below are **source-verified**; no runtime probe.

## Evidence matrix

| Required capability | Public tool / action | Registration + availability | Handler / source symbol | Persisted state read | Evidence class |
| --- | --- | --- | --- | --- | --- |
| Whole-farm grounding | `get_observation` | `src/farmbench/tools/registry/observe.ts#observeToolEntries`, order 0, phase `*`, provider-visible | `src/farmbench/engine/observe.ts#buildObservation` | `FarmState` seams, notices, scheduled | source-verified |
| Herd status, care ages, withdrawal chain, pickup risk | `get_herd_status` | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` line 137, phase `*`, no placeholder flag | `invokeE2` over `src/farmbench/engine/observe-views.ts#herdDetailView`, `#herdWithdrawalClocks`, `#withdrawalCauseView` | `HerdState.treatments`, `movements`, `care`, `scheduled` | source-verified |
| Remaining processor slots | `get_processor_queue` | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` line 2086, order 74.1, phase `*`, `readOnly: true` | `#manageProcessorQueue` (`registry-livestock-depth.ts` line 98) → `processorCapacityForState`, `processorCapacityGate`, `processorDeliverySlots` | `extendedSystems.processorDeliveryUsage`, `processorSlotLedger` | source-verified |
| Movement ledger + certificate ids (page) | `get_livestock_movements` | `foundation.ts#foundationToolEntries` line 173, phase `*`, read-only | `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_PAGE` (50), high-water ids | `herd.movements` | source-verified |
| Weight-class timing | `manage_markets action=weight` | `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` | `src/farmbench/engine/market-rhythm.ts#weightClassAdvice`, `#WEIGHT_CLASSES` | `herd.avgWeightKg` when `herdId` supplied | source-verified |

## Complete trace

- **Exposed.** All five tools have exactly one registry entry each; `TOOL_REGISTRY` asserts name uniqueness at construction (`registry.ts#TOOL_BY_NAME`, line 912). `get_observation`, `get_herd_status`, `get_livestock_movements` are phase `*` (available at any phase); `get_processor_queue` is phase `*`; `manage_markets` is a mutation tool available in its declared phases. None is `placeholder: true` or `agentSafe: false`, so `providerVisibleTools()`/`exportToolSchemas()` admit them (`registry.ts` lines 962-975, 1157-1217). Caveat PA-06: the exported `manage_markets` schema does not advertise `herdId`, though its handler reads it.
- **Reachable.** `get_herd_status` and `get_livestock_movements` need no domain prerequisite. `get_processor_queue` is always callable. `get_observation` is always callable. The livestock mutation tools that follow orientation require `hasDomain(state,'livestock')`, which holds for the persona's opening farm (`registry.ts` lines 1041-1078).
- **Executed.** `get_processor_queue` calls the same `processorCapacityForState`/`processorDeliverySlots` pair the sale handlers call (`registry-livestock-depth.ts` lines 103-125). It ignores caller `dailyCapacityHead`/`usedToday` and echoes them in `ignoredArgs` (line 111). `#manageProcessorQueue` defaults `horizonDays` to 7; because the exported schema for this read tool reduces to `action` only, the optional horizon is not provider-discoverable (Low, covered in `verification.md`).
- **Effective / observable.** `get_herd_status` projects per-herd `welfare.band`, `breeding.status`, `withdrawal`, `withdrawalClocks` (longest remainder first, `observe-views.ts` lines 3932-3994), `standstill`, capacity, and the poultry batch list; the aggregate `withdrawal` names the blocking treatment's product and days remaining. Pickup risk is projected by `foundation.ts` lines 331-369: it reads `state.scheduled` `kind:'processing'` items, resolves the next due ordinal, reads `weatherForStateRead` for that day and returns `low|medium|high`; it is surfaced as `processorPickupRisk` on the herd view (`observe.ts#HerdObservation` line 1448). `get_livestock_movements` returns one 50-row page with page-local certificate ids and `nextCursor` rather than duplicating history.
- **Settled / durable.** All five paths are reads; no ledger/NAV mutation occurs here. The scheduled items they disclose are the authoritative receivables settled at Night (stage 6).
- **Repeatable.** Paging (`cursor`/`limit`), phase-`*` availability and read-only handlers make repeated orientation safe; no idempotency keys are needed.

## Gate clocks the agent can see before committing stock

| Clock | Source | Public read |
| --- | --- | --- |
| Arrival standstill (6 days) | `livestock-husbandry.ts#arrivalStandstill` (line 1378), `ARRIVAL_STANDSTILL_DAYS=6` | `get_herd_status` `standstill`; gate rejection carries `daysRemaining` |
| Treatment withdrawal | `livestock-health.ts#withdrawalTicksRemaining` (line 176), `#checkLivestockSaleAllowed` (line 205) | `withdrawalClocks` + `withdrawalCauseView`, ticks→days |
| Quarantine / control zone | `livestock-reportable.ts#orderStandstill` (line 197), `#insideControlZone` | gate `QUARANTINE_BLOCK`/`CONTROL_ZONE_BLOCK` with `daysRemaining` |
| Movement certificate | `livestock-movements.ts#certificateForHerd` (line 439), `#issueMovementCertificate` (line 258) | `get_livestock_movements` page-local certificate ids |
| Processor capacity | `livestock-processing.ts#processorCapacityForState` (line 144) | `get_processor_queue` `remainingToday`, `capacityBasis` |

## Guard paths

- Unknown herd id on `get_herd_status`/`manage_markets action=weight` returns `UNKNOWN_ID`/`UNKNOWN_ID` with the id echoed — non-destructive (source-verified).
- A too-large `limit` on read tools is capped at 200/25 by `registry.ts#fallbackInputSchema` and the paging helpers; `get_livestock_movements` uses the 50-row page.
- No caller-supplied economics are read by any orientation tool; `get_processor_queue` explicitly echoes ignored capacity numbers.
