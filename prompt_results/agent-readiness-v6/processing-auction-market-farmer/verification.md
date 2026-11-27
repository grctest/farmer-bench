# Verification — processing-and-auction-market farmer

## Documents and source read

- Prompt: `prompts/73-processing-auction-market-farmer.md` (full).
- Design docs: `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md` (Markets and logistics), `lat.md/tool-plumbing.md` (Livestock sales and processing), `lat.md/tools.md`, `lat.md/navigation.md` inventory, `lat.md/tool-domains.md`, `lat.md/livestock-systems.md` (Movement, processing, and reportables; Disease and health; Welfare and husbandry; Routine procedures), `lat.md/livestock.md`, `lat.md/compliance-trade.md` inventory, `lat.md/events-markets.md` inventory, `lat.md/enterprise-economics.md` inventory, `lat.md/finance.md`, `lat.md/finance-night.md` inventory, `lat.md/scoring.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`; root `README.md` and `CHANGELOG.md`.
- Source modules read or symbol-verified: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`, `#exportToolSchemas`; `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`, `#normalizeToolArgKeys`, `#toolStatusForCode`; `src/farmbench/tools/input-schema-fallbacks.ts` and `input-schema-fallbacks.json`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/runner/dispatcher.ts:1169,1387`; `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (:895-1130), `#get_processor_queue` (:1272-1282); `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`; `src/farmbench/tools/registry/animal-care.ts:623,666,862`; `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` (:330-599), `#manageProcessorQueue` (:72-107); `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (:189-946); `src/farmbench/tools/registry/foundation.ts#herdStatus`; `src/farmbench/engine/livestock-processing.ts` (`auctionFeeSchedule`, `AUCTION_BID_SPREAD_FRACTION`, `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD`, `processorDailyCapacity`, `processorCapacityGate`, `processorPickupFromSale`, `auctionSale`, `auctionBidsFromPrice`, `cullSettlementCents`, `processorDeliverySlots`, `processorDeliveryAcceptance`, `processorTransportSettlement`); `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`; `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`; `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, `#withdrawalTicksRemaining`; `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`; `src/farmbench/engine/livestock-movements.ts#certificateForHerd`; `src/farmbench/engine/livestock-reportable.ts#orderStandstill`; `src/farmbench/engine/market-system.ts#settleDueProcessing` (:248-256,713-773); `src/farmbench/engine/market-rhythm.ts#weightClassAdvice`, `#advanceMarketRhythmNight`; `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents`; `src/farmbench/engine/observe.ts#buildObservation`, `observe-views.ts`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#deferredSaleClawbackCents`; `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Evidence classes used

- **source-verified** for all registry, schema, dispatcher, handler, engine, Night, observation, settlement and invariant claims.
- **committed-artifact** for `docs/reference/scripted-year-baseline.json` profitability flags.
- **historical** for prior `agent-readiness*/` material used only as leads.
- No claim is labelled **runtime-probed**.

## What was not run

No `bun test`, full check chain, CLI commands, scripts, fixed-seed dispatcher probes, runtime probes or live providers were executed. No seed, ruleset, opening scenario or horizon was played.

## Caveats and unresolved checks

- A parallel remediation stream (A1–A16) may have changed source after this snapshot; re-check PA-01 through PA-04 before treating them as open.
- Outlet net proceeds, cross-year pickup timing and second-cycle repeatability remain unresolved without a runtime run.
- Several design docs were consulted as context only; all substantive claims cite current source symbols.
