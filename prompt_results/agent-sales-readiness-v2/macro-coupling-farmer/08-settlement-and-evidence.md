# Stage 8 - Settlement and evidence

**Question:** does a fixed-seed 365-day year show the adjusted cost landing in
cash, receivables, NAV or buyer standing, or is the coupling cosmetic?

## The loop

Order an input -> the macro-adjusted cost leaves cash as prepaid expenses ->
the morning delivery converts it to an inventory lot -> inventory is NAV ->
the sale of the crop brings the market price back in -> margin is the gap
between the two pass-throughs. Supplier standing moves once per settled order.

## What works - settlement is real

- **Cash:** `engine/input-market.ts#placeInputOrder` posts
  `prepaid_expenses` debit / `cash` credit for exactly `costCents`
  (lines 921-933) and re-derives `finance.cashCents` from the ledger
  (line 972).
- **Inventory / NAV:** the scheduled `input_delivery`
  (`#deliverDueInputOrders`, line 1050) resolves the prepaid lot into inventory
  on the morning tick; inventory is a NAV asset.
- **Standing:** `engine/input-supplier-standing.ts#withSupplierSettlementStanding`
  credits the supplier +1 (or +2 at >= 50,000c cost) once per order behind the
  `input_supplier_settled:<orderId>` marker, so a re-delivered order cannot
  double-count.
- **No receivables:** input orders are prepaid, so the only settlement legs are
  cash, prepaid, inventory and standing.
- **Output side:** the same corn close prices the crop sale
  (`engine/markets.ts#marketPrice`, dozens of callers), so the agent's margin
  genuinely sees both pass-throughs.

## Probe

Seed-1 dispatcher probe, evening session, corn 550c fixture:

```
board fertilizer-n unit 59c = order unit 59c
order cost 4,779c (90 units at 59c = 5,310c, less the 10% bulk tier = 531c)
cash before 10,000,000c -> after 9,995,221c   delta 4,779c
ledger posting: prepaid_expenses debit 4,779 / cash credit 4,779
```

Pure probe (seed 1, 365 evening closes): the corn move ranges -15.43% to
+11.74%, so the beta term is exercised across the year (fertilizer 100c ->
95c..104c; diesel 120c -> 118c..121c because only the 0.1 commodity beta is
live).

## What is broken or missing

- **F1 (Medium):** the energy leg contributes nothing, so diesel's dominant
  beta is cosmetic even though its cost is real.
- **F6 (Low) - no committed evidence isolates the input pass-through.** The
  committed reference artifact contains a lens named `macro-coupling-farmer`
  (`docs/reference/scripted-year-baseline.json`, seed 3, metric cash,
  `deltaCents: 14952`, `pass: true`), but it is defined with
  `marketLens('macro-coupling-farmer', 'market.corn price', 540, 310, ...)`
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts` line 1153).
  `marketLens` (lines 718-744) stocks a corn lot, patches the corn price and runs
  `SALE_STEPS` (`sell_spot`, lines 218-230). Its declared seam is the corn
  price and its recorded metric is the cash from that sale, so it does not
  isolate beta pass-through into input quotes. No committed artifact records an
  input quote or cost delta.
- The macro split is only in the tool response (`commodityMovePct`,
  `betaCommodity`, `betaEnergy`, `energyMovePct`), not in the ledger memo
  (`Order input fertilizer-n`) or in any report/NavBreakdown bucket, so a
  replay from the ledger alone cannot separate macro from base cost (low
  severity, part of F6).

## Verdict

**Settles for real on the commodity leg; energy is cosmetic; evidence is
incomplete.** The coupling is not a notice-only or advisory path - it moves
cash, assets and standing - but the persona's "macro-aware margin" cannot be
attributed from committed artifacts, and the half of the beta table driven by
energy never prices.

## Fix

1. F1: add an energy index or remove the energy betas.
2. F6: add one input-side lens (quote and buy fertilizer under a high vs low
   corn close) or a committed seed-1 probe artifact recording
   `{commodityMovePct, unitPriceCents, costCents}` for one indexed product, and
   include the macro terms in the order's ledger memo or a result field that
   survives in the transcript.

## Evidence

source-verified: `engine/input-market.ts#placeInputOrder`,
`#deliverDueInputOrders`, `engine/input-supplier-standing.ts#withSupplierSettlementStanding`,
`engine/markets.ts#marketPrice`.
probe (dispatch): seed-1 session, `get_input_market` + `order_input`.
probe (pure): seed-1 365 evening closes.
committed-artifact: `docs/reference/scripted-year-baseline.json` `macro-coupling-farmer` lens
(output-side), `src/farmbench/runner/lifecycle-drivers-environmental.ts#marketLens`.
