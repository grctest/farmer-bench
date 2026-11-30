# Verification — processing-and-auction market farmer

## Evidence classes used

- **source-verified**: read directly from current `src/` on 2026-11-29 (HEAD `b170effb`); all stage claims use this class.
- **committed-artifact**: lens `43-live-animal-auction-farmer` in `docs/reference/scripted-year-baseline.json#lensCounterfactuals`; dated evidence.
- **historical**: prompt capacity/settlement suspicions used as leads and explicitly refuted.
- **runtime-probed**: none. No operator authorization; no `bun test`, check chain, CLI, provider or probe. Runtime behavior **not re-probed**.

## Run parameters (for any future authorized probe)

Seed `--seed 1`; ruleset default `standard`; opening: default livestock opening with sale-ready herds; horizon 365 days. No probe executed.

## Dispatcher / shared-infrastructure chain (source-verified)

`TOOL_REGISTRY:579` → `providerVisibleTools:741` / `exportToolSchemas:807` → `availableToolsForState:715` → `validateToolArgs` `runner/tool-validation.ts:43` / `normalizeToolArgKeys` `tools/registry-types.ts:357` → `invokeTool` `runner/dispatcher.ts:901` → handler → engine → `buildObservation:2702` → `postLedgerEntry:141` → `scoreFarmRun:968` → `assertStateInvariants:115`.

## Symbols directly confirmed present

`marketsToolEntries:223`, `marketRhythmToolEntries:20`, `manageLivestockDepth:163`, `sellLivestockProduct:357`, `animalCareToolEntries:1897`; `auctionFeeSchedule:335`, `processorDeliverySlots:601`, `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD:45`, `AUCTION_BID_SPREAD_FRACTION:36`, `auctionSale:472`, `cullSettlementCents:384`, `processorTransportSettlement:834` (`livestock-processing.ts`); `livestockSaleGate`, `LIVESTOCK_SALE_GATE_CODES:52-54`, `saleGateForHerd:1380`, `checkLivestockSaleAllowed:92`, `withdrawalTicksRemaining:66`, `arrivalStandstill:1266`, `certificateForHerd:408`, `orderStandstill:201`; `createMarketSystem:198`, `settleDueProcessing:862` (caller `:324`); `weightClassAdvice:155`, `advanceMarketRhythmNight:83`, `qualityAdjustedPriceCents:158` (`market-rhythm.ts` / `market-sale-paths.ts`); `buildObservation:2702`, `observe-views.ts`; `postLedgerEntry:141`, `scoreFarmRun:968`, `livestockNavValueCents` (`zone-observability.ts`).

## Repo-wide caller searches performed

`send_to_processing` → only `species`/`headCount`/`pickupDay` read, first-match herd at `markets.ts:1133` (grounds PA-01). `weightClassAdvice` → only `market-rhythm.ts:155` and tool `:93` (grounds PA-02). `settleDueProcessing` → live caller `market-system.ts:324` (refutes prior concern). `processorCapacityForState` → both processor paths (refutes capacity concern).

## Limits

No claims about unread regions. No horizon-impossibility arithmetic needed. No runtime success claimed.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: tools/registry/markets.ts#send_to_processing (1180-1214, `find` at 1208, no herdId read). New/relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#settleDueProcessing`.
Changed files: `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/registry/markets.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
