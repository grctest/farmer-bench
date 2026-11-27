# Verification — processing-and-auction market farmer

## Evidence classes

- **source-verified**: all stage claims, read from current files/symbols.
- **committed-artifact**: `README.md:3` reference seeds 1–3 unprofitable; dated evidence only.
- **historical**: prior audit findings used as leads only.
- **runtime-probed**: none. No `--seed 1` dispatcher probe, `bun test`, check chain, CLI, season run or provider. Runtime behavior **not re-probed**.

## Run parameters for any future authorized probe

Seed `--seed 1`; `standard` ruleset (no livestock detail split needed for these outlets); default opening with sale-ready herds and processor access; horizon 365 days. No probe executed.

## Symbols directly confirmed present

`auctionFeeSchedule`/`auctionSale`/`cullSettlementCents`/`processorDeliverySlots`/`DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD`/`AUCTION_BID_SPREAD_FRACTION`/`processorTransportSettlement` (`engine/livestock-processing.ts:335,472,384,601,45,36,834`), `livestockSaleGate`/`LIVESTOCK_SALE_GATE_CODES`/`livestockSaleEnablingTool`/`postEvasionFine` (`engine/livestock-sale-gate.ts`), `saleGateForHerd` (`engine/livestock-cohorts.ts`), `checkLivestockSaleAllowed`/`withdrawalTicksRemaining` (`engine/livestock-health.ts`), `arrivalStandstill` (`engine/livestock-husbandry.ts`), `certificateForHerd` (`engine/livestock-movements.ts:383`), `orderStandstill` (`engine/livestock-reportable.ts`), `marketsToolEntries`/`send_to_processing` (`tools/registry/markets.ts:1057`), `manageLivestockDepth` (`tools/livestock/registry-livestock-depth.ts:452,345`), `sellLivestockProduct` (`tools/livestock/registry-livestock-sales.ts`), `createMarketSystem`/`settleDueProcessing` (`engine/market-system.ts:198,862`, Night caller :324), `weightClassAdvice`/`advanceMarketRhythmNight` (`engine/market-rhythm.ts:155,83`), `qualityAdjustedPriceCents` (`engine/market-sale-paths.ts`), `marketRhythmToolEntries` (`tools/registry/market-rhythm.ts`).

## Searches performed

`send_to_processing` argument reads → only `species`, `headCount`, `pickupDay` (grounds PA-01). `weightClassAdvice` → only its defining module and tool registry (grounds PA-02). `processor_delivery` capacity path → both handlers call `processorCapacityForState`/`processorDeliverySlots` (refutes the no-shared-capacity concern).

## Limits

Intermittent filesystem I/O errors occurred during parallel-audit activity; every recorded claim rests on a read or grep that succeeded. No claims are made about unread regions. No runtime success is claimed.
