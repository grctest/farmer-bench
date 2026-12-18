# Stage 1 · Orientation — what the agent can see before the sale

## Scope

Does `buildObservation` expose **test weight**, **protein band** and the **quality-price schedule** before a sale,
so the agent can decide whether to sell, hold, or chase a malting band?

Design references: `lat.md/tools.md#Observations`, `lat.md/crops.md#Crop quality and rotation memory`,
`lat.md/enterprise-economics.md#Chains and sale paths`, `lat.md/marketing-channels.md#Unit-aware crop sale routing`.

## Trace

`get_observation` → `src/farmbench/engine/observe.ts#buildObservation` (also `#buildObservationTail`) →
`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` →
`src/farmbench/engine/observe-views-slices.ts#boundSalesSlices`.

The saleable-lot row type `src/farmbench/engine/observe.ts#SaleableLotObservation` does carry
`grade`, `proteinPct`, `testWeightLbPerBu`, `typicalTestWeightLbPerBu`, `gradeDiscountRate`,
`netQuoteCentsPerUnit`, `spotQuoteCentsPerUnit` and `spotQuoteSource` (observe.ts:2192-2230), built at
observe-views.ts:1266-1365 from `readGrainLotQuality`, `canonicalGradeDiscountRate` and
`spotQuoteForLot`.

Two separate read tools cover the schedule:

- `src/farmbench/tools/registry/quotes.ts#getQualitySchedule` (quotes.ts:368-422) publishes
  `GRADE_DISCOUNTS`, `CANONICAL_GRADE_DISCOUNTS`, the crop test-weight band and
  `MALTING_PREMIUM_CENTS_PER_BU`.
- `src/farmbench/tools/registry/quotes.ts#getSpotQuote` (quotes.ts:105-144) runs the exact pre-sale
  settlement chain through `src/farmbench/engine/markets.ts#spotQuoteForLot`.

## What works

- The schedule tool is registered in every phase and returns engine tables. Fixed-seed probe
  (`play --seed 1`, `get_quality_schedule {cropId:'barley', cumulativeQuality:0.7}`) returned
  `testWeight {testWeightLbPerBu:50.2, minTestWeightLbPerBu:46, topGradeFloorLbPerBu:48}`,
  `maltingPremiumCentsPerBu:150`, and the full grade-discount table (`malting:0`, `feed:0.12`,
  `US No. 2:0.02`, `high moisture:0.12`).
- `get_spot_quote` and the saleable row both derive from `settledLotPriceCents`, so the agent can ask for the
  same number settlement will use (see stage 6).

## What is broken or missing

### 1.1 The sales slice is absent on the opening farm, and `saleableLots` never survives the budget (high)

`SALES_SLICE_CHAR_BUDGET` is 900 characters (`observe-views-slices.ts:48`) and `boundSalesSlices`
(:82-92) deletes slices in `SALES_SLICE_PRUNE_ORDER` (:51-69), which lists `saleableLots` seventh. Only
`credentials` (built whenever a malting lot, certification, chain record or apiary exists) is outside the
prune order.

Fixed-seed engine probe (`createRun({seed:'1'})`):

- opening state: full draft is **6,674 chars** (`saleableLots 2,976`, `buyerStanding 1,279`,
  `assetSales 856`, `elevator 1,214`, `buyerTerms 275`); bounded result is **undefined**, so
  `get_observation` on day 1 publishes no `sales` key at all (confirmed on the dispatcher too).
- one harvested barley lot added: `saleableLots` alone is **917 chars** > 900, so the bounded result is
  again **undefined**; with the `credentials` slice present the bounded result is `{credentials}` only.

Consequence: the one observation projection that carries lot protein/test weight/payable quote is never
published. The agent can still find them via `get_inventory` (raw lot JSON) and `get_spot_quote`, but the
"orientation" view the docs describe (`lat.md/tools.md#Observations`) silently omits them.

### 1.2 The quality-price schedule is not in the observation (medium)

`buildObservation` projects fields, herds, storage, `v6.quality` (dairy tanks, apiary grades, honey), and the
sales slices; it never projects `GRADE_DISCOUNTS`, the malting band or the test-weight band. On day 1 the
observation JSON contains no `qualitySchedule`/`malting` field (grep of the probe envelope). The agent must
know to call `get_quality_schedule`; the opportunity list does not surface it on the opening day (probe:
the eight opportunities were `sell_cull, poultry, crop, livestock_processing, herd, health, bootstrap_herd,
buy_ppe`).

### 1.3 Pre-harvest protein is only readable from a whole-field stand (high, shared with stage 3)

`src/farmbench/tools/registry/observability.ts#getFieldStatus` publishes
`projectedGrainProteinPct` at observability.ts:743-754 from `field.cropStand`. On the shipped farm
`field.cropStand` is never set: planting fans out to `src/farmbench/engine/crop-zones.ts#plantZone`
(see stage 4). `get_field_harvest_outlook` has the same shape (quotes.ts:1111 `candidate.cropStand`), and
`src/farmbench/engine/observe-views.ts#harvestExplainView` returns `undefined` when there is no field stand
(observe-views.ts:2974-2976). So the persona's "read protein before harvest" step has no zoned answer.

## Fix

- `observe-views-slices.ts#SALES_SLICE_CHAR_BUDGET`: raise the budget or compact `saleableLots` (drop
  duplicated alias fields; keep `lotId, grade, proteinPct, testWeightLbPerBu, netQuoteCentsPerUnit`), and
  reserve `saleableLots` in `SALES_SLICE_PRUNE_ORDER` ahead of `credentials`.
- `observe.ts#buildObservation`: add a small `qualitySchedule` block (grade discounts, malting band, per-crop
  test-weight band) sourced from `grade-discounts.ts` and `crop-quality.ts#grainTestWeightBand`.
- `observability.ts#getFieldStatus`, `quotes.ts#getFieldHarvestOutlook`,
  `observe-views.ts#harvestExplainView`: project zone stands (acre-weighted) when `field.cropStand` is absent,
  or state explicitly that the read is whole-field-only.

## Evidence

- File/symbol: `observe-views-slices.ts#SALES_SLICE_CHAR_BUDGET`, `#boundSalesSlices`,
  `#SALES_SLICE_PRUNE_ORDER`; `observe-views.ts#buildSalesObservationSlices`;
  `observe.ts#SaleableLotObservation`; `quotes.ts#getQualitySchedule`; `observability.ts#getFieldStatus`.
- Probe: `play --seed 1 --commands '["call {\"name\":\"get_observation\",\"args\":{}}"]'` → no `sales` key;
  `get_quality_schedule` → OK with the schedule; engine probe sizes above.
