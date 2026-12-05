# 82 / Stage 4 — Delivery

Trace: order → prepaid → scheduled `fuel_delivery` → morning delivery →
inventory lot → `FUEL_DELIVERED` notice.

## Evidence matrix

| Gate | Trace | Evidence | Verdict |
|---|---|---|---|
| Scheduled | `scheduleFuelDelivery` (`machinery-logistics.ts:1159-1238`): due = `nextMorning` (`:1104-1112`), id `FUEL-<machine>-<ticks>` via `uniqueNoticeId` (`:1183-1186`), lot id `FUEL-LOT-…` (`:1187-1190`), kind `fuel_delivery`, `storageStructureId` stamped at delivery | source-verified | Pass |
| Prepaid posting | `postLedgerEntry` prepaid_expenses debit / cash credit + manual `cashCents -= cost` (`:1191-1211`) | source-verified | Pass |
| Horizon guard | `deliveryOutsideHorizon` (`:1120-1125`) rejects day-365 orders in **both** branches; machine branch returns original `state` (rollback of consumption+ledger, `:1021-1032`) | source-verified | Pass for 1-year; see Low F7 for multi-year |
| Morning delivery | `deliverDueFuel` (`engine/machinery-system.ts:1076-1155`), called first in `createMachinerySystem.run` (`:268`); phase must be `morning`; `FUEL-` prefix + due ordinal ≤ today | source-verified | Pass |
| Once-only | Existing lot id → scheduled item dropped without reposting (`:1100-1106`); conversion posts inventory debit / prepaid credit once (`:1107-1124`); notice `NOTICE-FUEL-DELIVERED-<id>` (`:1144-1150`) | source-verified | Pass |
| Pump vs delivery | Pump: immediate, +20c/L premium, no fee/tier. Yard shortfall: next-morning, +15c/L fee with tiers. `order_input`: supplier lead (1/3/7d, Stage 2) | source-verified | Pass (comparison is observable from handler results) |

## Defects in this stage

- **F7 (Low): year-end ≠ session-end.** `deliveryOutsideHorizon` compares
  due year to *current* year, so a day-365 order is rejected
  `LIMIT_REACHED` even in a multi-year run where next year day 1 is inside
  the session. Safe (no stranded prepaid) but over-broad.
- **F6a (Low): discount disclosure mismatch.** `scheduleFuelDelivery`
  computes `discountCents` from `litres*(diesel+15)` (`:1180`) while
  `fuelDeliveryCostCents` grosses up from `max(120, diesel)`
  (`engine/fuel-pricing.ts:52`). When the quote is below 120 the *cost* is
  right but `discountCents` is overstated. `orderYardFuel` also hardcodes
  `grade:'summer'` in its result (`:1306`) regardless of the validated
  `grade` argument, and returns `litres:0` for the yard restock that was
  just ordered (`:1301`) — the quantity is in `delivery.litres`.

## Stage verdict: Functional (source-level)

Delivery scheduling, prepaid conversion, dedup, and rollback are all live
with callers. Runtime success is not claimed (not re-probed).
