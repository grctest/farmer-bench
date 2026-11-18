# 12 — Value-added processing and preservation

FarmBench grades and sells raw commodities and already has some processing: wash/pack/cooling lines, dairy, slaughter/auction, honey extraction, wool, and biogas/digestate (`lat.md/crop-operations.md#Specialty post-harvest and protected cultivation`, `lat.md/livestock.md#Dairy and processing`, `lat.md/enterprise-economics.md#Apiary quality`). Missing is the broad **value-added processing and food-preservation layer** farms use to capture margin and cut spoilage: cheese/butter, canning, freezing, curing/smoking, fermentation, and dried goods.

## Implementation status

**Implemented (v1).** `src/farmbench/engine/value-added-processing.ts` adds five capital lines (cheese, butter, canning, freezing, curing) as NAV-bearing structures, consumes raw kg lots into graded finished lots with real labour/energy costs, and applies a one-time shelf-life haircut at Night. Tools are `build_processing_line`, `process_value_added_batch` and `get_value_added_status`. See `lat.md/crop-operations.md#Value-added processing` and `tests/unit/engine/value-added-processing.test.ts`.

Not yet implemented: facility certification, packaging/label workflow, and direct-sale pricing of finished goods (finished lots currently carry preserved value only).

## What exists today

- Wash/pack, cooling and grading lines with capacity, labour and energy — `processHarvestLot`, `POSTHARVEST_LINES` in `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation`.
- Grain drying and safe-storage moisture — `lat.md/crop-operations.md#Hauling and storage`.
- Milk components and grade — `lat.md/livestock.md#Dairy and processing`.
- Direct/CSA/food-hub sales — `lat.md/marketing-channels.md#Direct channels`.
- Storage capacity, spoilage and bin preparation — `lat.md/crop-operations.md#Hauling and storage`.

There is no general small-scale processing line, no preservation shelf-life model, and no grading/sale path for processed goods beyond the raw commodity lots.

## The gap

Real farms capture margin through:

- **Dairy value-add** — cheese, butter, yoghurt from milk, with yield ratios, ageing, temperature control and distinct product grades (the base milk grade already exists).
- **Preservation** — canning, freezing, dehydrating and curing/smoking, each with shelf life, energy/labour cost, and spoilage risk if the cold chain or seal fails.
- **Fermentation** — silage (not currently modelled as a preservation path) and fermented products.
- **Meat processing** — cutting, curing and smoking beyond auction/live-animal sale.
- **Packaging and labelling** — value-added goods need labels and food-safety documentation, extending `lat.md/compliance-trade.md#Documents and label constraints`.
- **Capacity and regulation** — small processors need licensed facilities, inspections and a separate labour/skill profile.
- **Market fit** — processed goods sell through direct channels, farmers' markets or specialty buyers at a premium, but with capacity limits and standing effects already modelled in `lat.md/marketing-channels.md#Direct channels`.

## Why it matters for an AI agent

Value-added processing is a *transform-and-sell* decision: is the extra labour, capital, energy and regulatory burden rewarded by a higher price and lower spoilage? The agent must choose between selling raw and processing, respect capacity and shelf life, and keep compliance documentation. That is a meaningful margin-optimisation decision absent from the current raw-commodity sales path.

## Implementation sketch

1. **Catalog (`lat.md/catalog-domains.md#Operations catalogs`)**: add `processingLines` — product, input lots, yield ratios, labour/energy per batch, cycle time, shelf life, required certification, and output grade.
2. **State seam (`lat.md/state-seams.md#Field and records`, `lat.md/state-model.md#Core and extensions`)**: optional `processingState` — owned lines, batches in progress, finished goods lots with expiry ticks, and a bounded history.
3. **System (`lat.md/crop-operations.md#Operation handlers`)**: add a processing pass that advances batches and shelf life, posts energy/labour through the ledger, and moves finished goods into inventory lots (`lat.md/state-seams.md#Field and records` storage seam).
4. **Work orders (`lat.md/scheduler.md#Work orders`)**: `build_processing_line`, `run_batch`, `package_lot`, `check_shelf_life`; skill-gated via `lat.md/environmental-systems.md#Worker safety`.
5. **Sales (`lat.md/marketing-channels.md#Direct channels`, `lat.md/tool-plumbing.md#Livestock sales and processing`)**: add processed-product sale paths with premiums, capacity and standing effects; route through `qualityAdjustedPriceCents` (`lat.md/enterprise-economics.md#Chains and sale paths`).
6. **Compliance (`lat.md/compliance-trade.md#Food safety`, `lat.md/compliance-trade.md#Certifications`)**: require facility certification and lot traceability for processed goods; reuse `traceabilityComplete`.
7. **Tools (`lat.md/tool-catalog.md#Markets and logistics`, `lat.md/tool-catalog.md#Crop and animal expansion`)**: `process_lot`, `get_processing_status`, `sell_processed` in the storage/logistics and expansion groups.
8. **Scoring/validity (`lat.md/scoring.md#NAV and outcomes`, `lat.md/validity.md#Calibration and performance`)**: processed-good NAV and spoilage bands; prove raw sale is not always optimal and processing is not a free margin.

## Accelerators

- `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` is the near-exact template: capital line, daily capacity, labour/energy charge, lot upgrade — extend it rather than inventing new processing physics.
- `lat.md/crop-operations.md#Hauling and storage` already has spoilage, moisture and storage-capacity logic that shelf life can build on.
- `lat.md/marketing-channels.md#Direct channels` already prices premiums and enforces capacity/standing for differentiated sales.
- `lat.md/compliance-trade.md#Food safety` already provides traceability and residue gates for processed lots.

## Acceptance signals

- An agent can choose to process a surplus into a higher-value product and sell it through a direct channel for a net gain after labour, energy and certification costs.
- Shelf-life mismanagement produces real spoilage losses, so batch sizing and timing are decisions.
- Runs with no processing lines retain current raw-commodity behaviour and hashes.
