# 82 / Stage 6 — Shock cover

Helpers: `supplyShockPriceMultiplier` (`engine/supply-shocks.ts:109-128`,
floors at 1, status-based only), `rationedSupplyQuantity` (`:180-213`,
50% substitute recovery, 1000th rounding), `activeSupplyShocks` (`:85-93`,
date-aware).

## Evidence matrix

| Gate | Trace | Evidence | Verdict |
|---|---|---|---|
| Price cover | `dieselQuoteCentsPerL` pre-filters `activeSupplyShocks` then multiplies (`engine/machinery.ts:1337-1346`) — live in `refuel`, `order_input` (via `placeInputOrder:734-741`), observation (Stage 1 caveat) | source-verified | Pass |
| Scheduler price cover | `postWorkOrderCosts` calls `supplyShockPriceMultiplier(state.supplyShocks?.records,…)` **without date filtering** (`engine/scheduler/index.ts:1872-1876`); a date-expired but not-yet-swept `active` record still multiplies burn | source-verified | Partial (Low) |
| Order-time rationing — `order_input` | `placeInputOrder` applies `supplyShockRationingPct`+`rationedSupplyQuantity`, floors to integer `fulfillable`, `STOCK_OUT` at 0, `PARTIAL_FILL` otherwise (`engine/input-market.ts:710-733,959`) | source-verified | Pass |
| Order-time rationing — `refuel` | **No rationing call** in `refuelToolEntry`/`orderYardFuel`/`scheduleFuelDelivery` (full handler read). Already-active fuel shocks raise price but deliver full litres | source-verified | **Fail — F2 (High)** |
| Mid-flight rationing | `revalidateSupplyShockExposure` (`engine/supply-shocks.ts:370-501`) runs when a shock *starts*: pending `fuel_delivery`/`input_delivery` reduced, prepaid refund posted (`:450-465`), `FUEL_RATIONED` notice (`:467-480`), zero-quantity orders dropped after refund | source-verified | Pass for shocks starting after order |
| Rejected-order cash safety | `STOCK_OUT`/validation returns occur before any ledger posting in `placeInputOrder` (`:677-733`); `refuel` capacity/funds rejections return original state (Stage 3/4) | source-verified | Pass |

## Notes

- Revalidation can set fractional litres (`rationedSupplyQuantity` rounds to
  0.001, `supply-shocks.ts:203-212`; quantity carried through at `:436,481-487`),
  breaking the integer-litre invariant the purchase paths enforce. The
  delivered lot then carries a fractional `quantity`. Low (part of F2 fix scope).
- Inventory bridging a shock works mechanically: yard lots bought pre-shock
  burn at lot book value on the yard-draw leg; the F1 phantom-price leg only
  distorts the expense account, not physical litres.

## Stage verdict: Partial

Price shocks reach every diesel quote; quantity rationing reaches
`order_input` and mid-flight orders, but not `refuel` orders placed during
an active fuel shock (F2).
