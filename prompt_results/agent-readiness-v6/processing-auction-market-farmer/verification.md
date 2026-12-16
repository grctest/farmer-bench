# Verification

## Evidence basis
- Ruleset `realism_v1`; 365-day horizon; documented `--seed 1`; default opening; detail `individual` by default.
- Runtime probing: **none**.

## What was checked
- `src/farmbench/tools/registry/markets.ts` `send_to_processing` description (1394) and pickupDay validation (1420-1445).
- `src/farmbench/engine/livestock-processing.ts`: `AUCTION_BID_SPREAD_FRACTION` (42), `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` (51), `processorPickupFromSale` (489), `auctionFeeSchedule` (541), `cullSettlementCents` (590), `processorDeliverySlots` (807).
- `src/farmbench/engine/market-system.ts#settleDueProcessing` (1131) and its Night call (550).
- Sale gate symbols and deadstock mapping (`livestock-sale-gate.ts:134`).
- `src/farmbench/engine/market-rhythm.ts#weightClassAdvice` and the `marketRhythmToolEntries` registration.

## Evidence classes
- source-verified: all claims except the explicitly marked carried claim.
- historical: PA-01/PA ids from the prompt.
- runtime-probed: none.

## Limits
No tests, check chain, live provider or dispatcher probe. Economic viability not concluded. The Night-invariant rejection of an unbounded pickup day was not re-derived. Frontend docs out of scope.
