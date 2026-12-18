# Stage 6 - Sale and processing: live, auction, carcass, pork lot and curing

**Persona:** swine / pork farmer
**Fixed evidence setup:** seed `42` · ruleset `realism_v1` · opening `standard` · horizon `365` days
**Runtime:** not re-probed. Evidence classes below.

## Evidence matrix

| # | Claim | Evidence class | Source |
| --- | --- | --- | --- |
| 6.1 | `manage_livestock action=sell` settles live head at the engine cull quote; caller price marks (`priceCentsPerHead`, `priceCentsPerKg`) are echoed as ignored. | source-verified | `src/farmbench/tools/livestock/registry-livestock.ts:2720-2801, 2999-3010` |
| 6.2 | Live sale routes through the authoritative `livestockSaleGate` (standstill, quarantine, control zone, withdrawal, deadstock, certificate) before any cash or head moves; transport welfare prices a multiplier and may post a violation. | source-verified | `src/farmbench/tools/livestock/registry-livestock.ts:2833-2835, 2904-2972`; `src/farmbench/engine/livestock-sale-gate.ts:471-755` |
| 6.3 | `manage_livestock action=auction` is handled in the depth layer with the same sale gate, engine-owned reserve/shrink/commission, and a seeded bid ladder; caller bid/reserve/commission/shrink values are ignored. | source-verified | `src/farmbench/tools/livestock/registry-livestock-depth.ts:269-510` |
| 6.4 | `send_to_processing` (markets order 66, `M/A/E`) is the carcass outlet: it gates through the sale gate, books a per-day processor slot ledger, derives grade from herd state, and prices swine at `live lb × 0.74 × pork price × grade multiplier`. | source-verified | `src/farmbench/tools/registry/markets.ts:1415-1424, 1533-1565, 1584-1615, 1650-1700` |
| 6.5 | Swine carcass grade is derived from persisted weight/condition/health/quarantine; `processing` for a quarantined herd, else A/B/C demerits. | source-verified | `src/farmbench/engine/livestock-processing.ts:347-390` |
| 6.6 | Processor capacity is `max(largest herd, min(500, ceil(0.6 × total head)))` per day, persisted usage per year-day, and a slot ledger keyed by processor/year/day; an over-capacity load is refused before head or value removal. | source-verified | `src/farmbench/engine/livestock-processing.ts:51-160, 220-246`; `src/farmbench/tools/registry/markets.ts:1743-1777` |
| 6.7 | The carcass payout is booked as a receivable and collected in cash on the pickup day by the Night `settleDueProcessing`; the pickup scheduled item carries the head already removed. | source-verified | `src/farmbench/engine/market-system.ts:550, 1124-1173`; `src/farmbench/engine/livestock-processing.ts#processorPickupFromSale`; `src/farmbench/tools/registry/markets.ts:1871-1930` |
| 6.8 | `process_livestock` (animal-care order 92.5) consumes live head and mints a catalog-priced inventory lot (`pork` for swine) with grade, processing-quality snapshot and provenance; cash is booked at sale, not at processing. | source-verified | `src/farmbench/tools/registry/animal-care.ts:1153-1525`; `src/farmbench/engine/animal-enterprises.ts:148-195` |
| 6.9 | `process_livestock` prices every processed head at the herd `avgWeightKg` (or the species cull default), not at per-head weights, unless animal ids are scoped. | source-verified | `src/farmbench/tools/registry/animal-care.ts:1358-1359, 1332-1340` |
| 6.10 | `manage_livestock action=collect product=pork unit=kg` is admitted by the product check (pork is the swine raw-meat product) but then requires a persisted `productUnitsByProductId.pork` bucket. No writer anywhere in `src/` ever creates a pork (or any meat) per-product bucket; only `eggs` and `wool` buckets are written. The call therefore always returns `INSUFFICIENT_INVENTORY` without an enabling tool. | source-verified | `src/farmbench/tools/livestock/registry-livestock.ts:439-447, 1234-1251, 455-482, 1532-1543`; writers `src/farmbench/engine/species-husbandry.ts:411-414` (eggs) and `src/farmbench/engine/livestock-husbandry.ts:2041-2061` (wool) |
| 6.11 | The `process_value_added_batch` description explicitly tells the agent to "Produce an accepted raw lot with manage_livestock collect (action=collect, product=milk or a lb-meat product, unit=kg)". | source-verified | `src/farmbench/tools/registry/value-added-processing.ts:108-117` |
| 6.12 | `sell_product product=pork` prices the lot from the catalog quote through `settledLotPriceCents`; a processed lot's provenance prevents a second head removal, and a residue test plus withdrawal gate applies. | source-verified | `src/farmbench/tools/livestock/registry-livestock-sales.ts:476-720, 798-911, 1338-1497`; `src/farmbench/tools/registry/markets.ts:909-960` |
| 6.13 | `sell_product` is visible without livestock only when processed inventory, a value-added line or a batch exists; otherwise it is livestock-gated. | source-verified | `src/farmbench/tools/registry.ts:1041-1078` |
| 6.14 | The `curing` value-added line accepts `pork` (input alias set), consumes a lb/kg pork lot through `consumeInventoryQuantity`, yields 0.72, sells as `processed_curing` at 3,000 c/kg, and is gated on spoilage/withdrawal/traceability. | source-verified | `src/farmbench/engine/value-added-processing.ts:129-152, 233-285, 887-1039, 625-666` |
| 6.15 | Curing line capital is `6,800,000` cents; labour is 25 c/min × 22 min/kg plus 540 c/kg energy. | source-verified | `src/farmbench/engine/value-added-processing.ts:129-152, 398` |
| 6.16 | Finished-good sale of `processed_curing` settles at the register price with spoilage and source-lineage gates; a processed lot without an origin batch is refused `UNKNOWN_LOT`. | source-verified | `src/farmbench/tools/registry/markets.ts:154-288`; `src/farmbench/engine/value-added-processing.ts:625-666` |

## Per-stage trace

- **Tool / schema:** `manage_livestock` (`sell`, `auction`, `collect`), `send_to_processing`,
  `process_livestock`, `sell_product`, `build_processing_line`,
  `process_value_added_batch`, `get_processor_queue`.
- **Registration / availability:** one `manage_livestock` entry; `send_to_processing` and
  `sell_product` are livestock-gated (sell_product also with value-added inventory);
  `process_livestock` available with any herd; value-added tools in the field_work group.
- **Handler:** `sellLivestock`, `manageLivestockDepth` (auction), `collectLivestock`,
  `send_to_processing` inline invoke, `process_livestock` inline invoke, `sellLivestockProduct`,
  `buildProcessingLine`, `processValueAddedBatch`.
- **Engine mutation:** head/value removal (`removeHeadAndValue` / `removeHead`); herd movement
  rows; processor usage/slot ledgers; inventory lot mint and consumption; value-added batch
  records; ledger postings.
- **Scheduler / Night caller:** `settleDueProcessing` (Night), `advanceProcessingNight`
  (shelf-life haircut), market closes.
- **Persisted state / invariants:** `processorDeliveryUsage`, `processorSlotLedger`,
  `scheduled` processing items, inventory lots with provenance, `valueAdded.lines/batches`,
  `livestock` head/value; invariants check non-negative head/value and unique ids.
- **Observation / alert:** `get_processor_queue`, sale envelopes with grade/weight/ignored args,
  `get_value_added_status` with shelf-life remaining and spoilage share.
- **Ledger / NAV:** live sale posts cash + book-value write-off; carcass delivery posts a
  receivable then cash; processing posts inventory/livestock/livestock_sales; finished-good sale
  posts cash against inventory. Each once.
- **Source symbols:** `sellLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:2720`),
  `process_livestock` (`src/farmbench/tools/registry/animal-care.ts:1156`),
  `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:476`),
  `processValueAddedBatch` (`src/farmbench/engine/value-added-processing.ts:887`).
- **Evidence class:** source-verified.

## Stage result

**Partially functional.** The sale side is broad and well-gated: every live/carcass outlet
shares the sale gate, movement-certificate requirement, withdrawal and welfare checks, and
processor slots are persisted. Curing is a complete path from a pork lot to a finished good.

The raw-meat collect route is dead (SW-03): `collect product=pork unit=kg` is documented and
admitted by the product check but can never find inventory because nothing writes the pork
bucket. The pork lot must instead come from `process_livestock` (or `send_to_processing` for
carcass cash), which is not what the value-added tool description tells the agent. The
processing and live-sale valuations also depend on the herd average weight, which the Stage 4
defect corrupts right after farrowing (SW-02).
