# Findings and fixes — honey-grade-buyer-bands farmer

No Critical, High or Medium findings: grade and buyer band both change price and capacity on the
live honey sale.

## F20-1 Stored `BuyerStanding.premiumPct` has no reader (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/apiary-quality.ts:454, 535-539`; sale recomputes from band at
  `src/farmbench/tools/livestock/registry-livestock-sales.ts:1001-1008`; observation at
  `src/farmbench/engine/observe-views.ts:1220-1222`.
- **Why it matters:** a persisted field that nothing reads can drift from `BUYER_BAND_PREMIUM_PCT`
  and mislead a reader into trusting it.
- **Fix:** drop the field from the persisted record, or derive it lazily from the band everywhere.
- **Regression (positive):** changing the stored premiumPct by hand does not change the sale price.
- **Regression (negative):** changing the band from reliable to preferred does raise the price.

## F20-2 Suspended gate multiplier contradicts the band table (Low)

- **Evidence class:** source-verified.
- **Where:** `apiary-quality.ts#buyerChannelGate:972-979` returns `priceMultiplier: 0.5`, while
  `BUYER_BAND_PREMIUM_PCT.suspended` is -15 (0.85).
- **Why it matters:** the 0.5 is unreachable today because the sale returns on `allowed: false`,
  but if a future caller used the multiplier it would pay a 50% haircut that no table justifies.
- **Fix:** return `buyerStandingPriceMultiplier('suspended')` for consistency, or document 0.5 as
  the stock-dump rate.
- **Regression (positive):** a suspended band gate reports the same multiplier as the band table.
- **Regression (negative):** a preferred band still reports 1.06.

## F20-3 Band caps diverge from the published default (Low)

- **Evidence class:** source-verified.
- **Where:** sale caps `registry-livestock-sales.ts:995-1000` (2000/500/100) vs
  `apiary-quality.ts#DEFAULT_BUYER_CHANNEL_LB` (500) and `lat.md/enterprise-economics.md:25`
  ("other bands clear up to ... 500 lb").
- **Why it matters:** the doc and the default suggest one cap, while the live sale gives a
  preferred buyer 4× and a watch buyer 1/5×.
- **Fix:** publish the per-band cap table as a named constant and cite it from the doc.
- **Regression (positive):** a watch-band buyer refuses a 150 lb sale.
- **Regression (negative):** a preferred-band buyer clears a 1,500 lb sale.
