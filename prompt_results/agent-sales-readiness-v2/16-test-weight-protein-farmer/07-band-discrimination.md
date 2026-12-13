# Stage 7 - Band discrimination under `--seed 1`

## What the loop needs

A low-protein and a high-protein lot must actually pay differently, not merely print different labels. The prompt asks for a seed-1 comparison; the rerun rules forbid dispatcher probes, so this is a **source-level comparison - not re-probed**.

## Source-level comparison

Using the published response surface (`barleyProteinPctFromNitrogen`): at soil supply 20 lb/ac and 100 lb/ac N pre-plant, effective N = 120, protein = 9.5 + (120-60) x 0.022 = 10.82% -> inside the band. At 250 lb/ac N, protein = 9.5 + (270-60) x 0.022 = 14.12% -> outside the band.

- In-band lot: `maltingBarleyQuality` accepts (assuming germination >= 95, moisture <= 13.5) -> grade `malting`, value factor up to 1.08.
- Out-of-band lot: grade `feed`, value factor 0.65-0.8; `GRADE_DISCOUNTS.feed` = 0.12, and `settle_elevator` subtracts a further 40 c/bu.
- At `settle_elevator` the gap is therefore the grade haircut plus roughly 190 c/bu on the paid price (150 premium vs 40 discount), before value-factor effects.

The gap is real in the source; its exact seed-1 cents were not measured.

## What works

The malting/feed distinction is not cosmetic: it changes grade, the lot value factor, the refusal matrix and (on the elevator/specialty path) cash.

## What is broken or missing

- On the spot path the gap is only the 0.12 feed haircut; there is no positive malting premium (F-16-02).
- Protein outside the band on the *low* side and *high* side both fall to feed; there is no separate protein-premium ladder for wheat or feed barley.

## Fix

If protein bands are meant to move price generally, add a published protein-premium table to `qualityAdjustedPriceCents`; otherwise state that only malting acceptance is priced.
