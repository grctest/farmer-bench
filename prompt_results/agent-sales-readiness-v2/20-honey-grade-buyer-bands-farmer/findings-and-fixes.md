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
- **Re-verified:** the stored field is set at `apiary-quality.ts:535-539`; the sale reads the band
  table instead (`registry-livestock-sales.ts:1001-1008`) and the observation does the same
  (`observe-views.ts:1220-1222`) (source-verified). `buyerStandingPriceMultiplier` callers pass a
  freshly derived `premiumPct`, never the persisted record (`registry-livestock-bees-actions.ts:1636-1652`).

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
- **Re-verified:** `apiary-quality.ts:972-979` returns the hard-coded `0.5`, and the sale returns
  immediately on `allowed: false` (`registry-livestock-sales.ts:1010-1021`), so the value is
  unreachable today (source-verified). The band table is `apiary-quality.ts:463-470`.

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
- **Re-verified:** the sale caps are `registry-livestock-sales.ts:995-1000`; the engine default is
  `DEFAULT_BUYER_CHANNEL_LB = 500` (`apiary-quality.ts:26`), also used as the upkeep tool's default
  cap (`registry-apiary-upkeep.ts:308`) (source-verified).

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| F20-1 | Confirmed Low; re-verified that the persisted `premiumPct` has no reader. |
| F20-2 | Confirmed Low; the 0.5 suspended multiplier is unreachable at the sale. |
| F20-3 | Confirmed Low; the 500 lb default is also the upkeep cap default. |

Counts: 3 confirmed, 0 corrected, 0 invalidated, 0 new. No finding was superseded and no
runtime probe was run.
