# Verification — processing-and-auction market farmer

## Evidence classes used

- **source-verified**: read directly from current `src/` symbol on 2026-11-28; all stage claims use this class.
- **committed-artifact**: `README.md:3`; baseline lens 43; dated evidence.
- **historical**: prompt capacity/settlement suspicions used as leads and explicitly refuted.
- **runtime-probed**: none. No operator authorization; no `bun test`, check chain, CLI, provider or probe. Runtime behavior **not re-probed**.

## Run parameters (for any future authorized probe)

Seed `--seed 1`; ruleset default `standard`; opening: default benchmark livestock opening with sale-ready herds; horizon 365 days. No probe executed.

## Symbols directly confirmed present

`marketsToolEntries` (`tools/registry/markets.ts`), `manageLivestockDepth` (`tools/livestock/registry-livestock-depth.ts`), `sellLivestockProduct` (`registry-livestock-sales.ts`), `animalCareToolEntries`; `TOOL_REGISTRY`/`availableToolsForState:714`/`exportToolSchemas:802`; `fallbackArgKeysFor:881`; `validateToolArgs` (`runner/tool-validation.ts:39`); `invokeTool:835`; `auctionFeeSchedule`/`processorDeliverySlots`/`DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD`/`AUCTION_BID_SPREAD_FRACTION`/`auctionSale`/`cullSettlementCents`/`processorTransportSettlement` (`engine/livestock-processing.ts`); `livestockSaleGate`/`LIVESTOCK_SALE_GATE_CODES` (`engine/livestock-sale-gate.ts`), `saleGateForHerd` (`livestock-cohorts.ts`), `checkLivestockSaleAllowed`/`withdrawalTicksRemaining` (`livestock-health.ts`), `arrivalStandstill` (`livestock-husbandry.ts`), `certificateForHerd` (`livestock-movements.ts`), `orderStandstill` (`livestock-reportable.ts`); `createMarketSystem:198`/`settleDueProcessing:862` (caller :324); `weightClassAdvice:155`/`advanceMarketRhythmNight` (`market-rhythm.ts`), `qualityAdjustedPriceCents` (`market-sale-paths.ts`), `marketRhythmToolEntries`; `buildObservation`/`observe-views.ts`; `postLedgerEntry`, `scoreFarmRun`, `livestockNavValueCents` (`zone-observability.ts`).

## Repo-wide caller searches performed

`send_to_processing` → only `species`/`headCount`/`pickupDay` read, first-match herd at `markets.ts:1101` (grounds PA-01). `weightClassAdvice` → only `market-rhythm.ts:155` and tool :93 (grounds PA-02). `settleDueProcessing` → live caller `market-system.ts:324` (refutes prior concern). `processorCapacityForState` → both processor paths (refutes capacity concern).

## Limits

No claims about unread regions. No horizon-impossibility arithmetic needed. No runtime success claimed.
