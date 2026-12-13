# Stage 3 - Premium constants

Are `MALTING_PREMIUM_CENTS_PER_BU` and `MALTING_FEED_DISCOUNT_CENTS_PER_BU`
consumed by a payment?

## What works

- Both are published in `src/farmbench/engine/market-sale-paths.ts:709-710`
  (150 and 40 cents/bu) and imported by both malting settlement call sites.
- Specialty outlet: `feedPrice = price - MALTING_FEED_DISCOUNT_CENTS_PER_BU`
  and `contractPrice = price + MALTING_PREMIUM_CENTS_PER_BU`
  (`src/farmbench/tools/registry/markets-specialty.ts:1538-1542`), then
  `maltingBarleySettlementCents` selects contract or feed price
  (`:1555-1561`) and that figure is posted to cash (`:1562`, `1800-1822`).
- Elevator outlet: the same constants price the malting/elevator settlement and
  the result is turned into the per-unit price used for the cash posting
  (`src/farmbench/tools/registry/logistics.ts:1804-1840`).
- `get_quality_schedule` publishes the premium so the agent can read it
  (`src/farmbench/tools/registry/quotes.ts:400-410`).

## What is broken or missing

- **Two independent malting authorities.** The specialty path gates on a signed
  malting contract plus harvest-report specs; the elevator path gates only on
  `lot.grade` and DON/Fusarium with no contract
  (`logistics.ts:1806-1818`). The same lot can therefore earn the malting
  premium at the elevator while failing the specialty claim, or vice versa.
- **The specialty terms duplicate the constant.**
  `SPECIALTY_PROGRAMME_TERMS` malting row carries `premiumCentsPerBu: 150`
  (`src/farmbench/engine/specialty-contracts.ts:733`), while the malting branch
  uses the `market-sale-paths` constant; the terms value feeds only the IP
  settlement (`markets-specialty.ts:1363-1368`). Changing one leaves the other
  stale.
- **Feed discount is not visible in the receipt** as its own line; only the
  final figure is reported, and that figure is the commodity `amount`
  (`markets-specialty.ts:1575`).

## How to fix

1. Make one malting settlement authority (a shared helper taking lot grade,
   report specs, DON and contract state) and call it from both outlets.
2. Remove the duplicated premium from `SPECIALTY_PROGRAMME_TERMS` or read it
   from the same constant.
3. Report `maltingPremiumCents` and `feedDiscountCents` as receipt lines.
