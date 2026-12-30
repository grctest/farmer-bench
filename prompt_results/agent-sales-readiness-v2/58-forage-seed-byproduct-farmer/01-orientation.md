# Orientation

## Scope

Does `buildObservation` surface forage lots, storage, RFV test results and sale tools?

## What is exposed (runtime-probed, seed 1)

`buildObservation` has **no top-level `forage` key** (`observation.forage === undefined`).
The forage block lives at `observation.v6.forage` (`src/farmbench/engine/observe.ts`,
`v6ObservationViews` → `forage` object). It publishes:

- `eligibleCrops: ["alfalfa", "cover_mix"]`
- `storageBands` (barn 0.5%/mo, field 4%, bag 1.5%, bunker 2.5%)
- `cutWindow`, `priceFactorNow` (1.08), `rainPriceFactor` (0.918)
- `lots[]` with `id, fieldId, cropId, quantityKg, moisturePct, qualityPct,
  valueCentsPerKg, harvestedYearIndex, harvestedDay, heatingRisk, enablingTool: manage_forage`
- `tests[]` with `id, lotId, orderedDay, resultDay, rfv (once resolved), enablingTool`
- `budget`, `enablingTool: "manage_forage"`

Sale surface in `observation.sales.saleableLots` (probe seed 1):

- A hay lot row does appear **only if it survives the 4-row slice**
  (`SALES_SLICE_LIMIT = 4` in `src/farmbench/engine/observe-views-slices.ts`,
  `saleable = inventory.filter(q>0).sort(byId).slice(0, 4)`). With the default
  four inventory lots (`L-001..L-004`) plus appended `L-HAY-*`, the hay rows were
  **cut entirely** (0 hay rows). Renamed to `A-HAY` it appeared once.
- The hay saleableLots row carries `basePriceCentsPerUnit: 18`,
  `netQuoteCentsPerUnit: 18`, `spotQuoteCentsPerUnit: 12`, `enablingTool: "sell_spot"`
  and **no RFV field**.

## Broken / missing for an agent

1. **RFV is never surfaced.** `SaleableLotObservation` (`observe.ts`) has no
   `rfv` field; `v6.forage.lots` has no `testedRfv`; and `advanceForageNight`
   (`src/farmbench/engine/forage.ts`, `tests.filter(t => t.rfv === undefined)`)
   deletes resolved tests, so `v6.forage.tests` is `[]` after the result lands.
   The only trace is a changed `valueCentsPerKg` (12 → 11).
2. **The straw lot can be crowded out.** `saleableLots` sorts by id and slices
   to 4; hay lots created late (e.g. `L-HAY-*`) are invisible in the observation.
   There is no priority by value or by `enablingTool`.
3. **Misleading quote.** The hay row reports `netQuoteCentsPerUnit: 18` while
   `sell_forage` actually pays 12¢/kg untested / 11¢/kg at RFV 92 (lot book
   value cap). `spotQuoteCentsPerUnit` (12) is the honest figure.
4. **Opportunity slot is dropped.** `sell_forage_byproduct` is registered as
   persona-critical (`profit-opportunities.ts`), but `selectObservedOpportunities`
   only reserves **1** slot for all critical ids and the array is filled by
   `sell_cull`; the hay lever never appears. Observed opportunities:
   `sell_cull, poultry, crop, livestock_processing, herd, health, bootstrap_herd, buy_ppe`.
5. The advertised tool is `sell_spot`, not `sell_forage`; an agent is never
   pointed at the RFV-aware sale tool.

## Fix

- Add `testedRfv` to `SaleableLotObservation` and to the `v6.forage.lots` row
  in `observe.ts` (read from `lot.storageQuality`/inventory `testedRfv`), and
  keep the last resolved test on the lot instead of only pruning it.
- Compute the hay saleableLots quote through `spotQuoteForLot` (it already
  applies the lot book-value cap) or publish `spotQuoteCentsPerUnit` as the
  authoritative quote for hay rows.
- Raise `PERSONA_CRITICAL_OPPORTUNITY_SLOTS` in `observe.ts`, or order critical
  ids by relevance so `sell_forage_byproduct` is not always beaten by `sell_cull`.
- In `observe-views.ts` `saleableLots`, slice by descending value (or keep one
  row per `enablingTool`) rather than pure `byId` order.

