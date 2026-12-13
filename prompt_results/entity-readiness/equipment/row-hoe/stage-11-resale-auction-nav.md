# Stage 11: Resale, auction and NAV

Verdict: **Functional**, with finding **USED-BASIS**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `sell_machine` (`machinery.ts:1477-1560`); `list_machine_auction` / `settle_machine_auction` / `relist_machine_auction` (`machinery-auction.ts:30`, `:127`, `:351`). |
| Resale | `#resaleValueAtCondition` (`machinery.ts:541-553`); `#realisticResaleValueCents` (`:618-633`) hours/age + 25% haircut; leased = 0. |
| Auction gross | `#auctionRealisedGrossCents` (`:2032-2088`): condition × hours × `max(0.4, 1−0.04×years)` × ±10% noise. |
| Commission / transport | `#auctionSettlement` (`:2183-2202`): 3% + 15,000¢. |
| Relist | 7,500¢ (`:1907`). |
| Reserve | `#auctionMeetsReserve` (`:2091-2105`), `#auctionHammerWithReserve` (`:2111-2128`). |
| Refusals | `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE` (`:1489-1530`). |
| Ledger | Once-keyed cash/equipment/gain-loss posting. |
| NAV | `src/farmbench/engine/scoring.ts:814-815`; the sold machine is removed in the same mutation. |
| Observation | `get_machinery_status` resale/book/sale/age readouts. |
| Evidence class | source-verified. |

## Assessment

All outlets consume the same persisted condition/hours; auction applies the
published depreciation, floor, noise, commission, transport and relist fee.

## Gap

**USED-BASIS**: the used price (210,000¢) far exceeds the stamped NAV (87,000¢)
(stage 2).
