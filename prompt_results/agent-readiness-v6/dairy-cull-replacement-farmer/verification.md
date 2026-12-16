# Verification

## Evidence basis
- Ruleset `realism_v1`; 365-day horizon; documented `--seed 1`; default opening; detail `individual` by default.
- Runtime probing: **none**.

## What was checked
- Symbols: `cullValueCents`, `defaultCullPriceCentsPerHead`, `DEFAULT_CULL_WEIGHT_KG` (`livestock-breeding.ts` 90/148/116); `cullClassForHerd`, `saleGateForHerd` (`livestock-cohorts.ts` 1487/1706); `cullPriceCurve` (`livestock-ration.ts` 1421); `cullQuoteForHerd` (`registry-livestock.ts` 2575, used 2746); `auctionFeeSchedule`/`AUCTION_BID_SPREAD_FRACTION`/`processorDeliverySlots`/`DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD`/`processorPickupFromSale`/`cullSettlementCents` (`livestock-processing.ts` 541/42/807/51/489/590); `buyLivestock` (`registry-livestock-sales.ts` 1820); housing 29/66/668; `arrivalStandstill` (`livestock-husbandry.ts` 1378).
- Deadstock hint mapping `livestock-sale-gate.ts:134`.
- Replacement target callers `registry-livestock-depth.ts:961`, `foundation.ts:448`.
- Dairy purchase wrapper `registry-livestock.ts:3440-3500`; `dairyReplacementValuation` at `dairy-operations.ts:360`.

## Evidence classes
- source-verified: all claims.
- historical: DC-01/02 and F1-F4 ids from the prompt.
- runtime-probed: none.

## Limits
No tests, check chain, live provider or dispatcher probe. Economic viability not concluded. Frontend docs out of scope.
