# Stage 1 — Orientation

Before booking a bouquet the agent needs to see finishing lines, raw flower lots, output finished lots, inherited grades, shelf-life dates and the finished-good sale tool. The generic views exist; no flower finishing state can be created.

## What works

- `buildObservation` (`observe.ts:2280`) publishes storage lots (`observe.ts:2453`) and an optional `valueAdded` view when state exists (`observe.ts:2148`, `observe-views.ts`), including owned lines and batches; sell-side opportunities are protected from crowding (`observe.ts:59-81,2424-2438`).
- `get_value_added_status` (or equivalent entry in `tools/registry/value-added-processing.ts`) reads owned lines and batches with enabling tools; `finishedGoodPriceCentsPerKg` is read at `tools/registry/value-added-processing.ts:98` to publish register prices.
- `buildSalesObservationSlices` publishes each lot's `grade`, `quantity`, `unit`, `traceable` and authoritative spot quote (`observe-views.ts:584-664`), so a finished lot with a grade would be visible.
- `get_food_safety_status` exposes withdrawal/traceability state used by `finishedGoodSaleGate` (`value-added-processing.ts:342-376`).

## What is broken or missing for an AI agent

- No flower finishing line can be built: `buildProcessingLine` (`value-added-processing.ts:427-500`) rejects an unknown `kind` (`UNKNOWN_PRODUCT` at `:433`), and `PROCESSING_LINES` (`:38-135`) has no bouquet/wreath key.
- No flower raw input can enter a line: `rawInputProductId` (`value-added-processing.ts:180-188`) accepts only `milk`, the produce set (`:155-165`) and the meat set (`:167-178`); a cut-stem product id is rejected with `UNKNOWN_PRODUCT` at `:534-539`.
- No `processed_bouquet`/`processed_wreath` output id exists, so `finishedGoodPriceCentsPerKg` (`:145-153`) cannot price it and `sell_finished_good` returns `UNKNOWN_PRODUCT` (`markets.ts:124-126`).
- No shelf-life date for flowers can be booked: `ProcessingBatchState.shelfLifeDays` (`:298-314`) comes from the line profile, which has no flower row.

## How to fix

1. Add `bouquet` and `wreath` entries to `PROCESSING_LINES` (`value-added-processing.ts:38-135`) with capacity, labour, energy, yield, shelf life and a provisional `salePriceCentsPerKg`.
2. Add a `flower`/`cut_stem` input alias and include cut-stem product ids in `rawInputProductId` (`:180-188`) and the input sets (`:155-178`).
3. Publish the new lines and their register prices through the status tool at `tools/registry/value-added-processing.ts:98`.

## Evidence

- `src/farmbench/engine/observe.ts:2280,2148,2424-2453`; `engine/observe-views.ts:584-664`; `engine/value-added-processing.ts:38-135,180-188,298-314,427-500`; `tools/registry/value-added-processing.ts:98`; `tools/registry/markets.ts:124-126`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('build_processing_line', { kind: 'bouquet' })` and `invokeTool('get_value_added_status', {})`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: `UNKNOWN_PRODUCT` at `value-added-processing.ts:433`. [[lat.md/tool-catalog#Observation and memory]]
