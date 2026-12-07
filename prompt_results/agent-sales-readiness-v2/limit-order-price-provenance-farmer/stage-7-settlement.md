# Stage 7 - Settlement

If an order fills, does it post real cash or a receivable rather than only a notice?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Fill calls `sellSpotLot` | `src/farmbench/engine/market-system.ts:1659-1671` | source-verified | Pass |
| Sale posts to the ledger | `sellSpotLot` `src/farmbench/engine/markets.ts` (`sellSpot`/ledger posting) | source-verified | Pass |
| Settlement mode is cash | `market-system.ts:1670` (`'cash'`) | source-verified | Pass |
| Buyer standing is recorded | `recordBuyerSale(next, 'elevator', sold.revenueCents)` `market-system.ts:1689` | source-verified | Pass |
| Fill notice is emitted | `market-system.ts:1672-1688` | source-verified | Pass |

## Trace

- Inventory is reduced and cash increased by the same sale path as `sell_spot`.
- The buyer standing for the elevator moves on the sale.
- The order row is removed from `scheduled` (`market-system.ts:1709-1714`).

## What works

A fill is a real economic event: inventory leaves, cash arrives, standing moves. It is not a notice-only action.

## What is broken

No defect found in settlement itself. The surrounding gaps are the year-rollover and lot-selection issues in stage 3.

## How to fix

Nothing in the settlement call; fix the queue metadata.
