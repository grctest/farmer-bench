# Verification - processing-and-auction-market farmer

## Fixed setup

Seed 42, ruleset `realism_v1`, "standard diversified farm", 365 days, detail `individual`. **Runtime: not re-probed.**

## What was verified

| Claim | Class | How |
|---|---|---|
| Auction reserve/shrink are engine constants; caller values ignored | source-verified | `registry-livestock-depth.ts:87-88,376-494` |
| `auctionSale` prices seeded bids against reserve | source-verified | `livestock-processing.ts:677-719` |
| Shared settlement breakdown across outlets | source-verified | `livestock-processing.ts#cullSettlementCents` (`:589-643`) |
| `send_to_processing` reads `herdId` (PA-01 refuted) | source-verified | `markets.ts:1328,1356-1398` |
| Scheduled processor pickups settle on Night | source-verified | `market-system.ts:437`, `#settleDueProcessing` (`:1004`) |
| Single sale gate across outlets | source-verified | `livestock-sale-gate.ts:405-691` |
| Weight advice is advisory | source-verified | `market-rhythm.ts:167-182`; `market-rhythm.ts:181-269` |

## What was not verified

- No 365-day run, no second sale cycle, no profitability.
- PA-02/PA-03 not re-derived (historical lead only).
- Exact dispatcher normalization of every alias not exercised.

## rg/grep queries used

- `send_to_processing` in `tools/registry/markets.ts`
- `settleDueProcessing` in `engine/market-system.ts`
- `weightClassAdvice|qualityAdjustedPriceCents|advanceMarketRhythmNight` across `engine`
- `export (function|const) (auctionFeeSchedule|AUCTION_BID_SPREAD_FRACTION|processorDeliverySlots|DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD|processorPickupFromSale|auctionSale|cullSettlementCents|processorTransportSettlement|processorDailyCapacity)` in `engine/livestock-processing.ts`
- `auction|processor_delivery|AUCTION_RESERVE_FRACTION|AUCTION_SHRINK_PCT` in `tools/livestock/registry-livestock-depth.ts`

## Evidence summary

7 source-verified claims; 0 committed-artifact; 0 runtime-probed; 0 historical used as proof. Findings: 0 Critical, 0 High, 0 Medium, 2 Low.

## Verdict

**Partially functional** overall. Technical outlet support is strong and no open functional defect was confirmed; economic viability and a full 365-day outlet-discipline cycle are **not established**.

## Enhancement pass

Re-verified both original findings and hunted for missed defects in the outlet loop (no runtime
probe; setup unchanged: seed 42, `realism_v1`, standard diversified farm, 365 days, detail
`individual`).

What was re-verified:

- PA-01: `markets.ts:1328`, `:1356-1398`. Confirmed - the "still open" note is stale.
- PA-W1: `market-rhythm.ts:167-182`, `tools/registry/market-rhythm.ts:181-269`. Confirmed advisory only.

What could not be re-verified: profitability, a second sale cycle and terminal state (need a
fixed-seed 365-day run; not authorized).

Queries used in this pass: `livestockResidueTest`, `lotFoodSafetyBlock`, `recordWelfareViolation`,
`processorDeliveryAcceptance`, `settleDueProcessing`, `dueYearIndex`, `kind === 'processing'`,
`processorPickupFromSale`, plus direct reads of `markets.ts` (send_to_processing),
`registry-livestock-depth.ts` (auction/processor branches), `livestock-processing.ts`,
`livestock-sale-gate.ts`, `market-system.ts`, `invariants-extra.ts` and `foundation.ts`.

Evidence-class summary for this pass: 4 findings source-verified (2 confirmed, 2 new);
0 committed-artifact; 0 runtime-probed; 0 historical used as proof.
