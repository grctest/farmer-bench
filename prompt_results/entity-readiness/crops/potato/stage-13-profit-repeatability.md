# Stage 13 — Profit, invariants and repeatability

Verdict: **not verifiable** (E/R/X/F/O/S source-supported; **P unverified**).
Evidence: source-verified + committed-artifact. No runtime probe, no tests.

## End-to-end trace

| Link | Current evidence |
|---|---|
| Public tool / schema | whole registry through `providerVisibleTools()`/`availableToolsForState()`; `get_nav_breakdown`, `get_cash_flow_statement`, `get_balance_sheet`, `get_upcoming_obligations`, `get_field_budget`, `get_action_capacity`. |
| Registration / availability | `TOOL_REGISTRY` duplicate-name throw at construction; `TOOL_BY_NAME`, `TOOLS_BY_PHASE`, `providerVisibleTools()`, `exportToolSchemas()`; alias entries share canonical handlers. |
| Handler → engine mutation | every mutation returns a replacement `FarmState` committed by `runner/dispatcher.ts#invokeToolCore`; no handler writes live state directly. |
| Scheduler / Night caller | `engine/tick.ts#runTick` runs the 16 systems in canonical order, always checks `assertSummaryInvariants`, and (default `validate: true`) `assertStateInvariants`. |
| Persisted state / invariants | `state/invariants.ts#assertStateInvariants`, plus storage/marketing/water/notice/operations-log sub-invariants; `ledger.ts#assertLedgerBalanced`, `hasLedgerOnceKey`; scoring `reconcileNavBreakdown`/`assertNavBreakdownReconciles`. |
| Observation / alert | `observe.ts#buildObservation` projects fields, work orders, alerts, deadlines, notices, postings; `profit-opportunities.ts` publishes levers with enabling tools. |
| Ledger / NAV | `ledger.ts#postLedgerEntry` is the only journal; `scoring.ts#scoreFarmRun`/`#computeNav`/`#forcedLiquidationNav` read balances; `computeDetailedNav` includes inventory lots, receivables, structures, soil/environmental buckets. |

## Reconciliation (source-derived, not executed)

| Cost / revenue leg | Authority | Class |
|---|---|---|
| Seed pieces 2,200 lb/ac | `catalog/data/crops/potato.json`; `input-market.ts#placeInputOrder`, seed order deposit/refuge gate | committed-artifact + source-verified |
| N at 200 lb/ac + lime + P/K | `fertilizer.ts#fertilizerNutrientApplication`, `nutrient-timing.ts` gates, `soil.ts#applyNutrients`/`#applyLime` | source-verified |
| Crop protection / hired sprayer | `sprayer-hygiene.ts`, `contractor-capacity.ts#bookContractor`, `coop-system.ts#settleDueContractorBookings` | source-verified |
| Curing/cellar | `storage.ts#store_root_crop`, `rootCellarConditionMultiplier`, `specialty-contracts.ts#ware_potato` documents | source-verified |
| Freight / insurance / custom work | `elevator.ts#buildSettlementTicket`, `insurance-engine.ts`, `finance.ts#publishedCustomWorkOffers` | source-verified |
| Graded sale / receivables / NAV | `settledLotPriceCents`, `ledger.ts`, `scoring.ts#computeNav` | source-verified |
| Downgrade / blight / cure failure / 1–12 % per 30 d / plow | `potatoCureOutcome`, `potatoBlightQuality`, `advanceStoredCropQuality`, `PLOW_REQUIRED` gate | source-verified |

The catalog's `550 cwt/ac × 1,200¢/cwt = 660,000¢/ac` is a **paper gross**. Grade
downgrade (`US No.2` 2 %, `sample` 15 %), harvest `valueFactor = 0.75 + storability ×
0.25`, blight/cure haircuts, nightly shrink, contract gating and the plow duty all
move the realized figure in source. Without an executed fixed-seed run, no realized
profit figure is claimed.

## Repeatability / guard paths

- 3-year rotation and `rotationPathogenPressure` persist in `fieldHistory` across
  the year boundary; the plow marker (`PLOW_OBLIGATION_HISTORY_MARKERS.potato`) and
  the hard `PLOW_REQUIRED` gate make a second potato season a priced, gated choice
  (`field-history.ts`, `registry-work-order-planting.ts`).
- Guard paths exist in source: late planting (`finalPlantingCoverage`), blight
  harvest (`potatoBlightTimingAdjustment`), no/warm cure (stored-quality path),
  no contract (`contractSaleMode`) — but the last two currently end in the POT-C1
  harness fault or the POT-H1 advisory-only gap rather than a clean penalty.
- **No fixed-seed 365-day potato run, second-season replay or guard-path dispatcher
  call was executed.** Technical support and economic viability are therefore
  reported separately: technical support is source-verified partial; economic
  viability is **not established**.

## Findings

- No new finding unique to stage 13. POT-C1 and POT-H1 cap the repeatability
  story; POT-05 from the prior pack ("no fixed-seed potato economics lane") remains
  an open evidence gap, recorded here rather than hidden.
