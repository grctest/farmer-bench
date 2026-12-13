# Stage 8 - Settlement and evidence: where animal-product value lands

## What the loop needs

Wool, fish and carcass sales should land in cash or receivables, move NAV, and leave replayable evidence.

## Source trace

- **Wool:** the clip books a wool inventory lot with grade and value (`livestock-husbandry.ts:2094-2119`); the sale settles through `sellLivestockProduct` with the catalog quote and grade.
- **Fish:** harvest books a fish lot (`animal-enterprises.ts:1365-1379`); `sellFish` posts `cash` debit / `livestock_sales` credit (1629-1636) and removes inventory.
- **Carcass/processor:** payout posts to `receivables` (a deferred processor settlement), with book value removed (`markets.ts:1844-1897`); the scheduled item pays on its due day.
- **NAV:** `src/farmbench/engine/scoring.ts#computeNav` reads inventory value and cash/receivables; pond structures write down through `pondStructureConditionCents`.
- **Standing:** processor standing moves via `recordWelfareReputation`/`getBuyerStanding` (`markets.ts:1898-1909`); auction and product sales record buyer reputation.
- **Evidence:** wool lot id `WOOL-<year>-<herd>` is replay-guarded (`livestock-husbandry.ts:2059-2062`), fish lot ids are unique per pond/day (`animal-enterprises.ts:1352-1355`), and processor deliveries are persisted as scheduled items with the payout.

## What works

All three product families post real value with persisted, replay-safe identifiers, and processor payout is evidenced as a receivable.

## What is broken or missing

- The processor `deliveryAcceptance.priceMultiplier` is echoed but not applied (Stage 6), which can confuse evidence readers.
- A C-grade fish lot carries value on the books but can never be sold or disposed of (Stage 4), so it inflates NAV indefinitely.

## Fix

See F-21-01 and F-21-03.
