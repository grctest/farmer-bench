# 08 — Settlement and evidence (prompt §3.8)

Question: does a fixed-seed 365-day year show the adjusted cost landing in
cash, receivables, NAV or buyer standing, or is the coupling cosmetic?
**Evidence: source-verified chains; no 365-day probe run (operator
override).** Scripted baseline in `README.md:3` is historical context only.

Traced landing of a macro-adjusted quote:

1. **Order:** `placeInputOrder:903-915` posts debit `prepaid_expenses` /
   credit `cash` at the macro-adjusted `costCents`; `finance.cashCents`
   refreshed from ledger (`:954`). Result echoes `unitPriceCents`,
   `commodityMovePct`, `priceMultiplier`, `priceShockApplied` (`:983-988`).
2. **Delivery:** `deliverDueInputOrders` (`input-market.ts:1057-1073`,
   morning tick via `market-system.ts:853`) moves prepaid → `inventory` at
   `order.amountCents` — the coupled cost becomes the lot's value basis, so
   NAV is preserved at delivery and the margin hit lands when the input is
   consumed or the crop is sold at an uncoupled (spot) price.
3. **Diesel burn:** refuel/TMR paths price litres through
   `dieselQuoteCentsPerL` into fuel-consumption postings
   (`tools/registry/inputs.ts:1013-1034` TMR entries); scheduler burn uses
   the divergent authority noted in 06 (no macro) — a real inconsistency in
   *where* the coupled cost lands, not in whether it lands.
4. **Standing:** settled orders credit supplier standing once
   (`withSupplierSettlementStanding`, `input-market.ts:960`), which then
   feeds the standing price multiplier (`:782`) — macro and standing
   compound multiplicatively in later quotes. Sale-side buyer standing
   (`recordBuyerSale`) is unaffected by input coupling (correctly: suppliers
   ≠ buyers).
5. **Receivables:** none directly — coupling affects prepaid/cash/inventory,
   never a receivable; deferred-pay contracts settle receivables from
   contract prices, which are not macro-adjusted (forward prices are
   clamped to `FORWARD_TERM_BANDS`, `calibrated-finance.ts:53`).

**Verdict.** Not cosmetic: commodity-coupled costs post real cash, become
inventory basis, and compound with standing. The energy leg's absence means
the diesel-heavy part of that landing is systematically understated on
energy-shock days (F-06-1). No seed-specific 365-day claim is made.
