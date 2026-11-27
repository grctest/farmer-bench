# Stage 2 — Lines

The agent needs `PROCESSING_LINES` to be the real published source of yields, costs, prices and shelf-life bands, with tools that build a line and process a raw kg lot. The line register is live and the tools are registered, but the numbers are provisional engine constants that bypass catalog validation and calibration.

## What works

- `PROCESSING_LINES` (`src/farmbench/engine/value-added-processing.ts:38-135`) is consumed at `:138-142` (type ids), `:330-334,405` (build/process profiles), `:500-503` (shelf life at batch creation) and `:145-153` (sale price). Yields, capacities, labour/energy costs and shelf lives are therefore actually applied, not decorative.
- `buildProcessingLine` and `processValueAddedBatch` are exposed through `build_processing_line`, `process_value_added_batch` and `get_value_added_status` (`src/farmbench/tools/registry/value-added-processing.ts:20,42,67`), assembled into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:141`.
- `processValueAddedBatch` (`value-added-processing.ts:396-585`) consumes a real raw lot (`consumeInventoryQuantity` at `:481-485`), charges labour/energy through a balanced inventory/cash posting (`:508-527`), enforces withdrawal and provenance (`:421-425,472-474`) and mints a graded `processed_*` lot with `processedFromLotId` (`:535-543`).
- Capital lines are NAV-bearing structures and `managed_livestock collect unit:'kg'` mints the raw milk/meat lots the gate accepts; [[lat.md/crop-operations#Value-added processing]] documents this chain.

## What is broken or missing for an AI agent

- Every `salePriceCentsPerKg` (8,500 / 9,500 / 1,200 / 1,500 / 3,000) is a hard-coded constant in `PROCESSING_LINES` (`:50,63,86,109,133`). The comment at `:31-37` admits they are provisional because the product catalog has no `processed_*` rows; a search of `src/farmbench/catalog` confirms none exist. Prices therefore skip `validateCatalogValue`, `PROVISIONAL_REGISTER`, `SOURCE_REGISTER` and `CALIBRATION_BANDS`. [[lat.md/catalog-domains#Schema and validation]] [[lat.md/validity#Calibration and performance]]
- Shelf-life bands (60/45/365/180/90 days, `:46,59,72,95,118`) and yield ratios are likewise uncalibrated and cannot be discovered through any catalog read tool.
- The finished lot's booked `valueCents` is provenance cost + transformation cost (`:475-479`), not the register price; the register price only realises on sale. An agent must use `get_value_added_status` to learn that distinction, which the tool description does not state.

## How to fix

- Add a `processed_*` product catalog domain (or rows) carrying price, yield, shelf life, labour and energy bands; load it via `loadCatalogBundle`/`validateCatalogValue`, register provisional estimates in `PROVISIONAL_REGISTER`/`SOURCE_REGISTER`, and add `CALIBRATION_BANDS` entries.
- Keep `finishedGoodPriceCentsPerKg` as the single accessor so all four caller chains reprice from one source, and have `buildObservation`/`get_value_added_status` echo the catalog id used.

## Evidence

- `src/farmbench/engine/value-added-processing.ts:31-37,38-135,138-142,396-585`; `src/farmbench/tools/registry/value-added-processing.ts:20,42,67`; `src/farmbench/tools/registry.ts:141`. [[lat.md/crop-operations#Value-added processing]] [[lat.md/crops#Yield and harvest]]
- Probe availability: `--seed 1` blocked by EIO; source-verified only.
