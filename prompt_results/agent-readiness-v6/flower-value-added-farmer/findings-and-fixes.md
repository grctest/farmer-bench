# Findings and fixes

## VA-1 (Medium) — In-code processing prices, no catalog rows (prior VA-06)

- **Where:** `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (56-199), `#finishedGoodPriceCentsPerKg` (206-212).
- **Why:** flower finished goods are priced from the engine register; the product catalog has no `processed_bouquet`/`processed_wreath`/`processed_dried_flowers` rows.
- **Effect:** any catalog-driven surface (input market, quotes, insurance, contracts) cannot name the product; only the engine-register path knows it.
- **Fix:** add catalog product rows (unit kg, category processed, price provenance) for the three flower finished goods and derive the engine price from them.
- **Positive regression:** `get_input_market` and `sell_product` both resolve `processed_bouquet`.
- **Negative regression:** unknown `processed_*` ids still return undefined.

## VA-2 (Medium) — Packaging is engine-only (prior VA-04 half)

- **Where:** `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries`.
- **Why:** the tool passes four args and no packaging field/state is exposed or priced.
- **Effect:** packaging cannot be chosen, observed or paid for; it is a documentation label.
- **Fix:** add a bounded packaging field on batches/finished lots, expose it in `get_value_added_status` and price it in the line cost.
- **Positive regression:** a packaged lot carries the state and cost.
- **Negative regression:** an unpackaged lot still sells at the base price.

## VA-3 (Medium) — Mass-denominated flower batches lose bunch identity

- **Where:** `src/farmbench/engine/value-added-processing.ts#rawLotQuantityKg` (268-282).
- **Why:** bunch lots convert through `flowerBunchesToPounds`/`LB_PER_KG` before batching, and finished goods are kg.
- **Effect:** the finished lot cannot be attributed back to an integer number of stems/bunches except through lineage metadata; yield comparisons across crops are mass-based.
- **Fix:** carry `rawBunches` on the batch/finished lot alongside kg, or denominate flower lines in bunches.
- **Positive regression:** a 100-bunch batch records 100 raw bunches and the matching kg.
- **Negative regression:** milk/meat lines keep kg.

## VA-4 (Low) — No flower NAV line

- **Where:** `src/farmbench/engine/state/nav.ts#detailedNavSync`.
- **Fix:** add an optional flower finished-good bucket.
- **Positive regression:** flower inventory shows its own NAV line.
- **Negative regression:** other inventory is unchanged.

## VA-5 (Low) — Stale AUD-02 note

- **Where:** `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` (1748-1749); `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` (657, 666).
- **Why:** the prompt says the flower heat branch is missing; it exists.
- **Fix:** update the audit note.
- **Positive regression:** hot bloom lowers grade.
- **Negative regression:** neutral days do not.
