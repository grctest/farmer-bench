# Findings and fixes

Ranked Critical / High / Medium / Low. No Critical or High findings were
source-verified. Runtime not re-probed.

---

## IB-03

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/catalog/data/products/manifest.json`
  (`chemical_dealer` at line 80 with `"bulk_discounts": []` at 84; `fuel_terminal`
  at 100 with `[]` at 104); consumed by
  `src/farmbench/engine/input-market.ts#placeInputOrder` (tier lookup at 669).
- **Why:** bulk chemical and bulk diesel buys through `order_input` receive no
  supplier bulk discount, so the "buy in bulk" edge is missing for two of the
  three input families the persona targets.
- **Exact fix:** publish realistic `bulk_discounts` tiers for `chemical_dealer`
  and `fuel_terminal` in `manifest.json` (e.g. 2% ≥ 500 units, 5% ≥ 1,000 units),
  mirroring the yard-fuel tiers, and validate them through the existing
  `products.ts:313` loop.
- **Positive regression:** order ≥ 1,000 units of a chemical from
  `chemical_dealer` → `discountCents > 0` and cost < gross.
- **Negative regression:** order 1 unit → `discountCents === 0`.

## IB-04

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/input-market.ts#placeInputOrder`
  (call at 770-774), `#macroCouplingReadout` (69-83),
  `#macroAdjustedUnitPriceCents` (119-142), `#MACRO_COUPLING_BETAS` (59-66).
- **Why:** `energyMovePct` is never passed (defaults to 0) and the readout hard-
  codes `energyMovePct: 0`, so the energy beta (diesel 0.6, fertilizer 0.25) never
  affects a quote. The agent's macro timing signal is one-legged.
- **Exact fix:** compute an energy move from `state.market` (or a published
  energy index) and pass it into `macroAdjustedUnitPriceCents` at line 770; return
  it from `macroCouplingReadout` instead of `0`.
- **Positive regression:** with a +10% energy move, a diesel index quote is
  higher than at 0%.
- **Negative regression:** with a 0% energy move, the quote is unchanged from today.

## IB-05

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS`
  (line 52), consumed at 112.
- **Why:** `input_delivery` is excluded from the payable wall. Because input orders
  are prepaid this is not a cash bug, but committed in-transit cash is then only
  visible through `inputMarketObservation.inputOrdersInTransitCents`, so an agent
  reading the obligations report can underestimate its committed cash.
- **Exact fix:** either add a non-payable "committed in-transit" line to the
  obligations report sourced from `inputOrdersInTransitCents`, or (if intended as
  a payable) add `input_delivery` to `PAYABLE_SCHEDULED_KINDS`.
- **Positive regression:** with a scheduled input delivery, the report shows the
  committed amount.
- **Negative regression:** with no scheduled input, the line is absent.

## IB-02 (resolved — do not re-report)

`inventoryCarryChargeNight` is wired into `createFinanceSystem`
(`finance-system.ts:200`) and posts a bounded daily carry debit under active
shocks. Confirmed at the current symbol; treat as resolved.

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 (IB-03, IB-04) |
| Low | 1 (IB-05) |
