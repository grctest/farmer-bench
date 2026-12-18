# Stage 5 - Calibration

**Question:** does `FSA_CALIBRATED_REFERENCE_CENTS` provide a calibrated
baseline that the coupling builds on?

## The loop

The persona reads FSA program prices (ARC/PLC elections, `get_fsa_payment`)
and input quotes in the same year. If both publish a "corn reference", the
agent should be able to tell which one prices its inputs.

## What the source shows

`src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS`
(line 278) is the 2026 FSA effective reference price table:

```
corn 442, soybean 1071, winter_wheat 635, oats 240   (cents per bushel)
```

Its consumers are all program authorities:

- `engine/fsa.ts#fsaPaymentReadout` (line 100) reads it for the ARC/PLC readout;
- `engine/programs.ts#FSA_PLC_REFERENCE_CENTS` (line 307) is a direct alias of it;
- `tools/registry/programs.ts#ARC_PLC_REFERENCE_CENTS` (line 192) re-exports it.

The coupling does **not** build on it. Its denominator is
`market.priceProfiles['corn'].basePriceCents`, which comes from the crop
catalog base price (`engine/scenario.ts` lines 643-651 builds `marketBasePrices`,
line 781 calls `createMarketState`). For corn that is **460c** in the shipped
catalog (`catalog/data/crops/corn.json` `base_price.amount_cents`), not 442c.

No code joins the two tables, and no calibration band covers the macro betas or
the coupling anchor (`src/farmbench/validity/calibration.ts#CALIBRATION_BANDS`
has no macro/commodity entry).

## Verdict

**Gap (F3, Low).** The calibrated reference is a program authority, not the
coupling baseline. The coupling anchor is a catalog market profile whose
provenance is `estimate`/`low` confidence (`catalog/data/crops/corn.json`
`provenance.economics`, projected by `engine/scenario.ts` lines 652-667),
while FSA's is a calibrated 2026 reference.
Two "corn references" differ by 18c (4.1%) with no stated relationship, so a
reader cannot tell which one is meant by "corn reference price".

## Fix

Preferred: document the split explicitly in `lat.md/enterprise-economics.md`
and `lat.md/catalog-domains.md` ("FSA reference prices are program payment
terms; input macro coupling uses the catalog market profile base") and add an
advisory readout that reports both numbers together.

Optional: add a calibration band binding the two within a stated tolerance, so
a future catalog edit cannot silently widen the gap.

No settlement change is required; do not switch the coupling to the FSA price
without an economic review - it is a program price, not a market quote.

## Evidence

source-verified: `engine/calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS`,
`engine/fsa.ts#fsaPaymentReadout`, `engine/programs.ts#FSA_PLC_REFERENCE_CENTS`,
`tools/registry/programs.ts#ARC_PLC_REFERENCE_CENTS`,
`engine/input-market.ts#commodityReferenceMovePct`, `engine/scenario.ts`,
`catalog/data/crops/corn.json`.
