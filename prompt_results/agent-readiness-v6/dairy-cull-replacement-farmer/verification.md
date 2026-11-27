# Verification — dairy-cull and replacement farmer

## Documents and source read

- Prompt: `prompts/72-dairy-cull-replacement-farmer.md` (full).
- Design docs: `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md` inventory, `lat.md/tool-domains.md`, `lat.md/livestock-systems.md` (Genetics and breeding; Movement, processing, and reportables; Housing and grazing), `lat.md/livestock.md`, `lat.md/enterprise-economics.md` inventory, `lat.md/events-markets.md` inventory, `lat.md/finance.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, `lat.md/scoring.md`; root `README.md` and `CHANGELOG.md`.
- Source modules read or symbol-verified: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`; `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`, `#normalizeToolArgKeys`; `src/farmbench/tools/input-schema-fallbacks.ts` and `input-schema-fallbacks.json`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/runner/dispatcher.ts:1169,1387`; `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd`, `#manageLivestock`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (:1034-1286), `#sellLivestockProduct`; `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` (:330-599,681-718), `#manageProcessorQueue`; `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry`; `src/farmbench/tools/registry/animal-care.ts:623,666,862`; `src/farmbench/tools/registry/markets.ts:895-1130,1272-1282`; `src/farmbench/tools/registry/foundation.ts#herdStatus`; `src/farmbench/engine/livestock-breeding.ts#cullValueCents`, `#defaultCullPriceCentsPerHead`, `#DEFAULT_CULL_WEIGHT_KG`, `#BREEDING_WINDOWS`; `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd`, `#purchaseBirthDate`, `#saleGateForHerd`; `src/farmbench/engine/livestock-processing.ts` (`auctionSale`, `auctionBidsFromPrice`, `auctionFeeSchedule`, `processorDeliverySlots`, `processorDailyCapacity`, `processorCapacityGate`, `processorDeliveryAcceptance`, `processorTransportSettlement`, `processorPickupFromSale`); `src/farmbench/engine/livestock-genetics.ts#replacementRate`, `#replacementTargetForHerd`; `src/farmbench/engine/housing.ts#checkHousingCapacity`, `HOUSING_KINDS`, `HOUSING_FULL`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`; `src/farmbench/engine/market-system.ts#settleDueProcessing` (:248-256,713-773); `src/farmbench/engine/observe.ts#buildObservation`, `#SalesCullObservation`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Evidence classes used

- **source-verified** for registry, schema, dispatcher, handler, cull-value, purchase, gate, processing, observation, ledger and invariant claims.
- **committed-artifact** for published reference-year profitability flags.
- **historical** for prior audit material used only as leads.
- No claim is labelled **runtime-probed**.

## What was not run

No `bun test`, full check chain, CLI commands, scripts, fixed-seed dispatcher probes, runtime probes or live providers were executed. No seed, ruleset, opening scenario or livestock-detail level was played.

## Caveats and unresolved checks

- A parallel remediation stream (A1–A16) may have changed source after this snapshot; re-check DC-01 through DC-04 before treating them as open.
- Turnover margins, second buy-cull-replace cycles and all-outlet settlement equality remain unresolved without a runtime run.
- `enterprise-economics.md` and `events-markets.md` were consulted as context only; no claim is based on them alone.
