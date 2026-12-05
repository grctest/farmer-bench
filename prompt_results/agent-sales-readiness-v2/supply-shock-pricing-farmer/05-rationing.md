# 05 — Rationing (prompt §3.5)

Question: does `rationedSupplyQuantity` constrain availability, and does that
reach a purchase or sale decision? **Evidence: source-verified.**

- Symbol: `engine/supply-shocks.ts:180#rationedSupplyQuantity` —
  `available = desired × min(1, rationingPct/100 + recovery/100)`, recovery
  50% when substitutes listed (`:201-205`); validates inputs with
  `RangeError`. `supplyShockRationingPct:131` takes the tightest active cap.
- Purchase path (live): `placeInputOrder` (`engine/input-market.ts:715-733`)
  — rationing applied to the standing-adjusted stock, floored to integer
  `fulfillable`; `0 → STOCK_OUT` (no charge, original state),
  `< quantity → PARTIAL_FILL` (`:959`), result data carries `rationingPct`,
  `substituteUsed`, `requestedQuantity`/`fulfilledQuantity`. Tool layer
  `order_input` (`tools/registry/inputs.ts:395,440-471`) adds an
  `INPUT_ETA_REVISED` notice naming the shock via `activeRationingShock`.
- Pending-order path (live, stronger): `revalidateSupplyShockExposure`
  (`supply-shocks.ts:370`) rewrites already-scheduled `input_delivery` and
  `fuel_delivery` quantities pro-rata with a balanced cash/prepaid refund
  posting (`:451-464`, cash refreshed from ledger `:496`) and
  `SUPPLY_SHOCK_ORDER_RATIONED`/`FUEL_RATIONED` notices; bridge/transport
  shocks instead delay pending deliveries **and open forward contracts**
  (`:503-582`). Called from `advanceSupplyShocks:317` on start/expire ticks.
- Quote path: `market-input-quote.ts:83-88` rations the category cap and
  reports `available` — but ignores supplier standing/stock/strike (see 06),
  so quote availability can overstate order fill.
- Sale decision: rationing never touches a sale price; its sale-side effect
  is only the bridge/transport delivery delay on open contracts. Input
  rationing reaches the sale indirectly: less fertilizer/fuel → smaller or
  later crop → less to sell (state effect via work orders, not price).

**Works.** Rationing is a real constraint with money back, not a notice:
refunds post, quantities shrink, `PARTIAL_FILL`/`STOCK_OUT` are honest
codes, and the agent is told the shortfall quantity.

**Gaps.** (a) Broadband record has `rationing_pct: 0` (`shocks.json:98`) —
inert today only because no product category matches; if F-05-2's category
fix lands naively it would zero a category. (b) Quote-vs-order availability
parity gap (F-05-3's sibling; filed as F-05-3 in findings as quote/order
divergence). (c) Fractional rationed quantities are floored at order time
but `revalidateSupplyShockExposure` can persist fractional scheduled
quantities (`:436` rounds to 3dp, not integer) — delivery of fractional
litres is intended for fuel, but unit lots inherit it.
