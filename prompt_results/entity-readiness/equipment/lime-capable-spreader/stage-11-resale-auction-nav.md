# Stage 11: Resale, auction and NAV

Verdict: **Functional**, with finding **USED-BASIS** (purchase basis, stage 2).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `sell_machine` (`machinery.ts:1477-1560`); `list_machine_auction` / `settle_machine_auction` / `relist_machine_auction` (`machinery-auction.ts:30`, `:127`, `:351`). |
| Resale | `#resaleValueAtCondition` (`machinery.ts:541-553`) from `fullConditionValueCents` and condition; `#realisticResaleValueCents` (`:618-633`) adds hours/age depreciation and the 25% haircut; leased kit is 0. |
| Options | Fitted factory options are capitalised in `fullConditionValueCents`, so the kit is reflected in the sale basis; `repairQuoteBreakdown` surfaces `optionsPriceCents`. |
| Auction gross | `#auctionRealisedGrossCents` (`:2032-2088`): condition × hours × `max(0.4, 1−0.04×years)` × ±10% seeded noise. |
| Commission / transport | `#auctionSettlement` (`:2183-2202`): 3% + 15,000¢. |
| Relist | `AUCTION_RELIST_COST_CENTS` 7,500 (`:1907`). |
| Reserve | `#auctionMeetsReserve` (`:2091-2105`), `#auctionHammerWithReserve` (`:2111-2128`). |
| Refusals | `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE` (`machinery.ts:1489-1530`). |
| Ledger | `postLedgerEntry` cash debit with equipment credit and gain/loss legs; once-keyed settlement. |
| NAV | `src/farmbench/engine/scoring.ts:814-815` sums machine resale; the sold machine is removed in the same mutation so asset and proceeds cannot both count. |
| Observation | `get_machinery_status`: resale, full-condition, book, sale quote, age, condition-at-resale. |
| Evidence class | source-verified. |

## Assessment

Every outlet reads the same persisted condition/hours/options basis; caller price labels are ignored and echoed. Auction applies the published depreciation, floor, noise, commission, transport and relist fee. A leased spreader cannot be sold and a pledged one needs a lien release.

## Gap

**USED-BASIS**: the used purchase price (1,260,000¢) is far above the stamped NAV (522,000¢), so the resale path starts from a basis that never reflected what was paid. See stage 2.
