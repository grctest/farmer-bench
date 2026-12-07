# Stage 5 - Rationing

Does `rationedSupplyQuantity` constrain availability, and does that reach a
purchase or sale decision?

**Verdict: Fully functional for purchases.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Helper | available = desired * min(1, rationPct/100 + recovery/100) | `src/farmbench/engine/supply-shocks.ts:201-234` |
| Tightest cap | minimum across active category records | `supply-shocks.ts:142-154` |
| Substitutes | union of names across records | `supply-shocks.ts:174-188` |
| Purchase path | `rationedSupplyQuantity({desiredQuantity: stocked,...})` | `src/farmbench/engine/input-market.ts:731-739` |
| Stock-out | `STOCK_OUT` when fulfillable <= 0 | `input-market.ts:740-750` |
| Order record | scheduled quantity = fulfillable | `input-market.ts:906-919` |
| Quote tool | same rationing | `src/farmbench/tools/registry/market-input-quote.ts:136-159` |
| Notice | `SUPPLY_SHOCK_ORDER_RATIONED` / `FUEL_RATIONED` | `supply-shocks.ts:491-504` |
| ETA notice | `INPUT_ETA_REVISED` names the rationing shock | `src/farmbench/tools/registry/inputs.ts:429-469` |

## Trace

An order is first capped by supplier stock/standing, then rationed. A partial
fill schedules only the available quantity and charges only that amount. Already
scheduled deliveries are revalidated when a shock starts: quantity is reduced,
the over-prepayment is refunded to cash, and a notice is filed
(`supply-shocks.ts:427-511`, refund posting `:474-489`).

## What works

- Rationing reaches both a read tool and the real order/settlement path.
- Substitutes recover a provisional 50% of the shortfall and this is reported.
- Existing orders are revalidated, not left pre-paid for undeliverable goods.

## What is missing

- Rationing is applied per order line, not as a persistent supplier stock
  decrement: `state.extendedSystems.inputMarket.stock` is read but never reduced
  by a purchase in this path, so repeated orders do not deplete stock. Medium
  (stock is non-depleting, so rationing is not a real inventory constraint).

## Fix

Debit the fulfilled quantity from the persisted input-market stock when the order
posts, or document the stock seam as a static cap.

## Evidence class

source-verified.
