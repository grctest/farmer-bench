# Verification — dairy-cull and replacement farmer

## Evidence classes

- **source-verified**: all stage claims, read from current files/symbols.
- **committed-artifact**: `README.md:3` reference seeds 1–3 unprofitable; dated evidence only.
- **historical**: prior audit findings used as leads only.
- **runtime-probed**: none. No `--seed 1` dispatcher probe, `bun test`, check chain, CLI, season run or provider. Runtime behavior **not re-probed**.

## Run parameters for any future authorized probe

Seed `--seed 1`; `standard` herd detail and `realism_v1` cohort/individual tested separately; default opening with at least one dairy herd and processor access; horizon 365 days. No probe executed.

## Symbols directly confirmed present

`cullValueCents`/`DEFAULT_CULL_WEIGHT_KG`/`defaultCullPriceCentsPerHead` (`engine/livestock-breeding.ts:82,108,140`), `cullClassForHerd` (`engine/livestock-cohorts.ts:1383`), `cullPriceCurve` (`engine/livestock-ration.ts`), `cullQuoteForHerd` (`tools/livestock/registry-livestock.ts:2028`), `buyLivestock` (`tools/livestock/registry-livestock-sales.ts:1403`), `purchaseLactationDay` (`engine/dairy-operations.ts:214`), `checkHousingCapacity` (`engine/housing.ts`), `livestockSaleGate`/`livestockSaleEnablingTool` (`engine/livestock-sale-gate.ts`), `arrivalStandstill` (`engine/livestock-husbandry.ts`), `auctionFeeSchedule`/`cullSettlementCents`/`processorDeliverySlots`/`AUCTION_BID_SPREAD_FRACTION`/`DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` (`engine/livestock-processing.ts:335,384,601,36,45`), `settleDueProcessing` (`engine/market-system.ts:862`, Night caller :324), `replacementRate`/`replacementTargetForHerd` (`engine/livestock-genetics.ts:361,611`), `SalesCullObservation` (`engine/observe.ts`).

## Searches performed

`replacementRate|replacementTargetForHerd` → only self-calls in `livestock-genetics.ts` (grounds DC-02). `lactating|lactationDay|daysBred` in `buyLivestock` → caller-driven production state at flat catalog price (grounds DC-01). `cullQuoteForHerd` → no caller price argument (refutes caller-price concerns).

## Limits

Intermittent filesystem I/O errors occurred during parallel-audit activity; every recorded claim rests on a read or grep that succeeded. No claims are made about unread regions. No runtime success is claimed.
