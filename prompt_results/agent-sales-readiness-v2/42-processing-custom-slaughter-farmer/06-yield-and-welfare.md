# Stage 6 — Yield and welfare

Question: do dressing yield and welfare multipliers change the dressed value posted as a receivable?

## What works

- **source-verified** The payout per head is the graded carcass value (fed species) or the state-derived cull quote (`cullQuoteForHerd`), with dressing labels 62% (beef), 74% (pork) and 72% (broiler) (`markets.ts:1660-1690`).
- **source-verified** Welfare enters twice, in bounded ways: `processorDeliveryAcceptance` rejects below the floor and returns a weight penalty (`livestock-processing.ts:975-1010`), and `processorTransportSettlement` scales effective head and payout by transport condition/hours/welfare (`markets.ts:1785-1800`).
- **source-verified** Processor standing scales the payout once (`processorStanding.priceMultiplier`, `:1800-1805`), a late-sale feed-waste haircut applies (`applyLateSaleDiscountCents`, `:1806-1815`), and a certification premium is resolved through the shared certification authority (`:1815-1830`).
- **source-verified** The final `certifiedPayoutCents` is the receivable amount (`:1855-1895`).

## What is broken

- **source-verified** The dressing percentages are hard-coded numbers in labels, not catalog data or a per-species authority, so a catalog edit cannot change them.
- **source-verified** Welfare affects payout only through transport and the acceptance floor; the on-farm welfare score itself does not scale the price (only the weight penalty and rejection).

Fix: move dressing yields into the species catalog and expose the welfare-to-price curve.

No caller-supplied weight/grade can change the payout: `avgWeightKg`, `weightKg`, `grade`, `gradeMultiplier` and capacity args are echoed as ignored (`markets.ts:1697-1708`).
