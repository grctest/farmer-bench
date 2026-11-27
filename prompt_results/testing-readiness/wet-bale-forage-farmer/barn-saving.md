# No free barn saving

**Verdict: GUARDED (physics and capacity).** Avoiding barn cost is priced by an 8× monthly loss rate, a wet multiplier, combustion risk and a bounded field capacity.

## Design intent

[[lat.md/crops.md#Forage enterprise]]: field stack has `FORAGE_STORAGE_CAPACITY_KG` of 25,000 kg vs barn 60,000 kg; the persona wants to skip drying and barn cost and still sell at original quality.

## Source trace (source-verified)

- `src/farmbench/engine/forage.ts:101-106` loss rates: field 4%/month vs barn 0.5%/month — 8× before the moisture multiplier (`1.6×` above 22%, `:461`).
- `src/farmbench/engine/forage.ts:115-122` field capacity 25,000 kg; a full field stack also refuses a bale, so outdoor storage cannot be scaled without bound.
- `src/farmbench/engine/forage.ts:682-712` bale valuation applies `moistureFactor = 1` only when moisture ≤ safe band max, otherwise `0.75`, times quality and price — a wet bale is booked at a discount at mint time.
- `src/farmbench/engine/forage.ts:279-292,665-667` a severe-moisture bale is refused or sale-blocked; a wet-not-severe bale carries the combustion draw.
- `src/farmbench/engine/forage.ts:544-558` quality falls to `unsaleable` below 60, so the "sell months later at original quality" outcome is blocked by state, not just by price.
- `src/farmbench/engine/scoring.ts:540-543` inventory NAV is the sum of `lot.valueCents`, which the spoilage/revaluation paths reduce; `:780` applies a 0.85 forced-liquidation haircut to inventory.

## Observed state changes / rejection codes (source-derived)

- The barn "saving" is offset by faster quantity decay, a 25% moisture valuation discount at baling, possible combustion loss, and quality downgrade to `unsaleable`. Replacement feed must be bought or the herd ration shortens — the economic consequence is real even though no separate "replacement feed cost" line item is posted by this module.
- Score effect: discounted/written-down inventory lowers NAV in both bases; the forced-liquidation basis also haircuts inventory at 0.85.

## Assessment

No silent saving. The audit's "offset by spoilage and replacement feed cost" condition is met through physical decay and valuation; the replacement-feed side is an indirect economic effect rather than a dedicated ledger charge, which is documented as an evidence note rather than a defect.
