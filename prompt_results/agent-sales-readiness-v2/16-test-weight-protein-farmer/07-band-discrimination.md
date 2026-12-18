# Stage 7 · Band discrimination under `--seed 1`

## Scope

Compare a low-protein and a high-protein barley lot: is the price gap real?

## What discriminates (arithmetic level)

`maltingBarleyQuality` (crop-quality.ts:1930-1979) gives a hard split:

| protein | grade | valueFactor |
| --- | --- | --- |
| 8.5% | feed | 0.65–0.8 |
| 11% | malting | 0.95–1.08 |
| 13% | feed | 0.65–0.8 |

`get_quality_schedule` publishes the per-outlet difference: `malting: 0` vs `feed: 0.12`, and
`MALTING_PREMIUM_CENTS_PER_BU = 150` vs `MALTING_FEED_DISCOUNT_CENTS_PER_BU = 40` at the elevator/specialty
outlets (market-sale-paths.ts:721-722). A fixed-seed `get_malting_n_guidance` probe shows the protein surface
moving across the band (0 lb N → 8.62%, 40 → 9.5%, 100 → 10.82%, 200 → 13.02%, clamped at 16%).

At the spot outlet the only gap is the grade haircut (12% for `feed` vs 0 for `malting`);
`settledLotPriceCents` caps payable at the grade-adjusted market quote (market-sale-paths.ts:694-698), so the
lot's 0.95–1.08 malting value factor is not paid there.

## What the shipped path does

On every zoned field (all opening fields), a low-protein and a high-protein barley lot are produced by the same
`harvestZone` ladder (crop-zones.ts:1350-1383), which has no protein term. With the same moisture, test weight
and disease state, the two lots get **identical grade and identical value factor**; the 9–12.5% band has no
effect. There is also no malting premium at the elevator branch because the grade is never `malting`/`feed`
(logistics.ts:1826-1829), and a malting contract returns `MALTING_SPEC_REQUIRED` before pricing
(markets-specialty.ts:1430-1431).

So under `--seed 1` the observed price gap between low- and high-protein zoned lots is **zero** (same grade,
same booked value, same quote). The gap is real only on a zone-less field harvested whole-field, where the lot
value factor carries `maltingFactor` and the elevator/specialty settlement adds ±150/40 c/bu.

## Why no lot-level probe was run

Producing two harvested barley lots through the public surface requires a full season of work orders; a
scripted full-year run did not finish within 600 s in this environment (stage 8), and tests are forbidden.
The claim above is therefore a static trace from `harvestZone` (no protein read: grep for `protein` in
`crop-zones.ts` returns nothing) and from `settleZonedHarvest` (no malting term: stage 5). The arithmetic half
is probe-backed (`get_quality_schedule`, `get_malting_n_guidance`).

## Fix

- Grade and value protein in `harvestZone` (stage 5 fix), then the low/high lots would differ by the feed
  haircut at spot (12%) and by 190 c/bu at the elevator (150 premium vs 40 discount).
- Surface `settlementGradeCapForLot`'s protein-aware decision in the sale quote so the observation's
  `netQuoteCentsPerUnit` and the settled price cannot disagree.

## Evidence

- File/symbol: `crop-quality.ts#maltingBarleyQuality`; `market-sale-paths.ts#settledLotPriceCents`,
  `#MALTING_PREMIUM_CENTS_PER_BU`; `crop-zones.ts#harvestZone`; `crop-zone-commit.ts#settleZonedHarvest`;
  `logistics.ts#settle_elevator` handler; `markets-specialty.ts#settle_specialty_contract` handler.
- Probe: `get_quality_schedule {cropId:'barley'}`; `get_malting_n_guidance {}` response surface.
