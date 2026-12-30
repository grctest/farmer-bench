# Settlement

## Scope

If an order fills, does it post real cash or a receivable rather than only a notice?

## Evidence

- `source-verified`: `src/farmbench/engine/market-system.ts#settleLimitOrdersNight` calls `sellSpotLot(..., 'cash', false, true)` and then posts `Limit order friction` for `spotSaleFrictionCents`. `src/farmbench/engine/markets.ts#sellSpotLot` posts balanced ledger entries: debit `cash`, credit `crop_sales`, with a `storage` debit if drying applies, and consumes inventory. It also calls `recordBuyerSale(next, 'elevator', sold.revenueCents)` (`market-system.ts:2082`), which changes buyer standing.
- `runtime-probed` (`--seed 1`, day 1 morning -> day 2 morning): a 1,000 bu corn limit order at 1c filled at 460c. The ledger shows:
  - `Limit order fill: SCHED-0-1-0001`: debit `cash` 460,000; credit `crop_sales` 460,000.
  - `Limit order friction: corn`: debit `marketing` 1,150; credit `cash` 1,150 (0.25% of notional).
  - `NOTICE-LIMIT-FILLED-SCHED-0-1-0001` with code `LIMIT_ORDER_FILLED`; the lot was removed (`cornQty: 1000 -> 0`).
- `runtime-probed`: after the same Night tick, `receivables` remained `0` (limit fills settle as cash, not credit), `cashCents` moved `10,000,000 -> 10,318,197` including the sale inflow and other Night outflows, elevator standing moved `50 -> 52`, and NAV moved `22,597,700 -> 22,512,271` (the drop is from unrelated Night lease/upkeep costs, not from the fill; the sale itself adds 460,000 cash and removes a 460,000 inventory asset, with 1,150 friction).
- `source-verified`: `settleLimitOrdersNight` is also covered by `lat.md/events-markets.md#Markets and risks` (night-only work) and `lat.md/marketing-channels.md#Resting limit orders`.

## What works

- The fill is not notice-only: it posts balanced cash/crop-sales and friction ledger entries, deletes the sold lot, updates buyer standing, and emits a durable fill notice keyed by order id.
- The fill runs through the same `sellSpotLot` ledger authority as spot sales, so double-entry balances hold.

## What is broken or missing

- No receivable path exists for a limit order; that is consistent with the documented cash sale, but the stage asks "cash or receivable". If deferred-pay limit sales are intended, there is currently no way to route a Night fill to `receivables` (the `settlementAccount` argument is hard-coded to `'cash'` in `settleLimitOrdersNight`).
- There is no `settlementAccount` or `paymentTerm` field on a `limit_order` scheduled row, so an agent cannot express a deferred sale.

## Fix

- If deferred limit fills are in scope, add `settlementAccount?: 'cash' | 'receivables'` to the limit-order row and pass it to `sellSpotLot` after the same credit/standing gates; otherwise document explicitly that limit fills are always cash.
- Add a regression test asserting the ledger entries and `LIMIT_ORDER_FILLED` notice for one fill, and another asserting a friction-only zero-notional edge does not post an unbalanced entry.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Runtime probe: seed 1 fill ledger, notice, lot removal, standing and NAV
- Outcome: **real cash settlement works; receivables are not available**
