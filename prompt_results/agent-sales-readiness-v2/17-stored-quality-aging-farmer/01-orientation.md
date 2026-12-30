# 01 — Orientation: does the observation show stored days, grade and expected degradation before the agent decides?

## What the docs say

`lat.md/crops.md#Crop quality and rotation memory` states that
`src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` is the nightly
quality-aging writer and regrades grain lots in place. No dedicated pre-sale
storage-aging readout is named in the public tool catalogue.

## What the agent can see

| Read surface | Current grade | Days in storage | Expected next grade / degradation | `storageLossPct` on grain |
|---|---|---|---|---|
| `buildSalesObservationSlices` → `sales.saleableLots[]` | yes (`grade`, `netQuoteCentsPerUnit`) | no | no | no |
| `grainStorageView` → `storage.lots[]` | yes (`grade`) | partial: `storedYearIndex` + `storedDay` | no | **no** (root/produce only) |
| `get_storage_status` | no | no | no (risk only: `nextDaySpoilagePct`, mycotoxin, heating) | no |
| `get_quality_schedule` | n/a | n/a | no storage-days ladder | n/a |
| `get_spot_quote` | yes (`grade`, `gradeAdjustedMarketPriceCents`) | no | no | no |

Source evidence:

- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (line
  ~1574) builds `saleableLots` from `readGrainLotQuality(lot)` and the live
  `spotQuoteForLot`; it adds no `storedDay`/`storedYearIndex` and no projected
  grade.
- `src/farmbench/engine/observe-views.ts` calls
  `src/farmbench/engine/crop-quality.ts#cropQualitySaleOverlay` for every
  saleable lot (line ~1707). That overlay only fills potato, sugar-beet and
  barley-germination fields; for ordinary grain it returns
  `{ lotId, cropId, outlet, grade, advisoryOnly: true }` with no elapsed days
  and no projected grade.
- `src/farmbench/engine/observe-views-slices.ts#grainStorageView` publishes
  `storedYearIndex` and `storedDay` for a stored grain lot (lines ~516–520) so
  the agent can subtract the current day itself, but its `storageLossPct` /
  `storability` fields are gated behind `rootLot` (the object literal ends with
  `...(quality === undefined || !rootLot ? {} : { storability, curingDays,
  storageLossPct, ... })`).
- `src/farmbench/tools/registry/observability.ts#getStorageStatus` builds grain
  rows through `preSaleStorageRiskView` →
  `src/farmbench/engine/drying.ts#grainStorageRiskReadout`. It returns
  moisture, wet-holding, mycotoxin, heating and `nextDaySpoilagePct` — no
  `grade`, no days stored, no projected grade and no `storageLossPct`.
- `src/farmbench/tools/registry/quotes.ts#get_quality_schedule` publishes
  `GRADE_DISCOUNTS`, test-weight bands and the malting premium, but never
  publishes the storage-days ladder (`grainGradeAfterStorageDays`).

### The saleable-lot slice can omit the harvested grain lot entirely

`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` takes
`saleable = [...state.inventory].filter(quantity > 0).sort(byId).slice(0,
SALES_SLICE_LIMIT)` with `SALES_SLICE_LIMIT = 4` (`observe-views-slices.ts`)
and no crop/saleable filter. The seed-1 opening inventory holds `L-001`
diesel, `L-002` layer-ration, `L-003` straw-bedding and `L-004` spare-parts;
all four sort before any harvested lot. In the seed-1 probe the injected
grain lot `L-PROBE-1` was absent from `sales.saleableLots`
(`saleableIds: ["L-001"]`) even while `get_spot_quote` priced it correctly.
So the main orientation slice can hide the grain lot the agent needs to
decide about.

## Why this matters for the agent

`grainGradeAfterStorageDays` is monotonic and non-linear (`US No. 2` at 60
effective days, `US No. 3` at 120, `sample` at 240; a `storage_sensitive` crop
runs 1.5× faster, and malting drops to feed at 180). An agent that only sees
the *hot* risk readout (`get_storage_status`) and the current grade cannot
tell how many days remain to the next grade step, how long the lot has already
been stored, or that the grain lot's settlement price is also docked by a
hidden `storageLossPct` (`rootStorageSettlementDock` is applied to every lot
that supplies `storageQuality`, not only root lots).

## Verdict for this stage

**Partially working (orientation gap, medium severity).** Current grade reaches
every sales read; stored day is inferable from
`storage.lots[].storedDay`/`storedYearIndex`. The projected grade and the
grain `storageLossPct` — the two numbers needed to plan a storage-timing
decision — are not published.

## Fix

1. Add `daysStored`, `storageLossPct`, `storageSensitive` and
   `projectedGrade30d` (via `grainGradeAfterStorageDays(lot.grade, days + 30,
   isStorageSensitiveCrop(lot.productId))`) to the lot row in
   `src/farmbench/engine/observe-views-slices.ts#grainStorageView` and to the
   grain rows in `src/farmbench/tools/registry/observability.ts#getStorageStatus`.
2. Add the storage-days ladder to `get_quality_schedule` so the schedule is
   observable through a public tool rather than hard-coded by the agent.
3. Remove the `!rootLot` gate on `storageLossPct` so the settlement dock is
   visible where it is priced.

