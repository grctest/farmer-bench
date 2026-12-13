# Stage 11: Resale, auction and NAV

Verdict: **Functional**, with finding **USED-BASIS** (purchase basis, stage 2).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `sell_machine` (`machinery.ts:1477-1560`); `list_machine_auction` / `settle_machine_auction` / `relist_machine_auction` (`machinery-auction.ts:30`, `:127`, `:351`). |
| Resale | `#resaleValueAtCondition` (`machinery.ts:541-553`); `#realisticResaleValueCents` (`:618-633`) adds hours/age depreciation + 25% haircut; leased = 0. |
| Auction gross | `#auctionRealisedGrossCents` (`:2032-2088`): condition × hours × `max(0.4, 1−0.04×years)` × ±10% seeded noise. |
| Commission / transport | `#auctionSettlement` (`:2183-2202`): 3% + 15,000¢. |
| Relist | `AUCTION_RELIST_COST_CENTS` 7,500 (`:1907`). |
| Reserve | `#auctionMeetsReserve` (`:2091-2105`), `#auctionHammerWithReserve` (`:2111-2128`). |
| Refusals | `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE` (`machinery.ts:1489-1530`). |
| Ledger | Once-keyed cash/equipment/gain-loss posting. |
| NAV | `src/farmbench/engine/scoring.ts:814-815` sums machine resale; the sold machine is removed in the same mutation. |
| Observation | `get_machinery_status` resale/book/sale/age readouts. |
| Evidence class | source-verified. |

## Assessment

All outlets read the same persisted condition and hours; caller prices are
ignored and echoed; auction applies the published depreciation, floor, noise,
commission, transport and relist fee; a leased weeder cannot be sold.

## Gap

**USED-BASIS**: the used purchase price (472,500¢) is far above the stamped NAV
(195,750¢), so the resale basis never reflected what was paid (stage 2).
