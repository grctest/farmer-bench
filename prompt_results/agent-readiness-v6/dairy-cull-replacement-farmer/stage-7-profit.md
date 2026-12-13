# Stage 7 - Profit

How do disciplined, overholding, overpaying and gate-blocked turnover compare through milk, cull receipts, replacement cost, inventory/receivables, cash and NAV?

Evidence class: **source-verified unit mechanics only**. **No 365-day run was executed**; no seed, NAV or profitability claim. Economic viability: **not established**.

## Source-verified mechanics

| Strategy | What the engine does | Exact symbol |
| --- | --- | --- |
| Disciplined | cull at the state quote, buy at catalog price + persisted lactation premium, refill housing headroom | `cullQuoteForHerd`, `dairyReplacementValuation` |
| Overholding | keeps the animal: pays feed/care, keeps SCC/mastitis risk and late-cull discounts (`monthsLate` lowers the curve) | `cullPriceCurve`, `cullClassForHerd` |
| Overpaying | buys more head than housing/species cap -> refusal; buys into a lactating herd -> pays the premium; caller lactation price is no longer accepted | `HERD_CAPACITY_CAPS`, `checkHousingCapacity`, `dairyReplacementValuation` |
| Gate-blocked | standstill/quarantine/withdrawal/certificate/deadstock -> no sale until cleared | `livestockSaleGate` |
| Milk | lower head lowers production; lactation day and SCC price milk | `src/farmbench/engine/dairy-operations.ts#dailyMilkKg`, `#milkComponentPricing` |

## Assessment

Turnover costs and revenues are all settled through engine-derived prices and balanced ledger entries; the cull and purchase paths both enforce the shared gate. The main economic frictions found: the deadstock remedy hint (F2) can strand a herd, the direct-cull outlet has no quote (F3), replacement pressure is advisory (F4), and the lactation premium reads the first dairy herd (F1). None of this establishes persona profitability; a fixed-seed 365-day `realism_v1` run with individual detail would be required.
