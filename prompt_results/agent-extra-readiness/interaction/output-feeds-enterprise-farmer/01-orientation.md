# Stage 1 — Orientation

Persona step: before any transformation, observe source lots, processed outputs and inventory quantities.

## Source-verified

- `get_inventory` (`src/farmbench/tools/registry/observe.ts#observeToolEntries`, order 2) returns `state.inventory` with pagination; `get_observation` calls `buildObservation` (`engine/observe.ts#buildObservation`), which exposes `storage` (`StorageObservation`), `sales` (`buildSalesObservationSlices`) and optional `valueAdded`/`postharvest` slices when those seams exist.
- `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` and `get_value_added_status` publish profiles and a `redirect:['sell_direct']` hint; `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` publishes line kinds.
- Processing tools are registered: `build_processing_line`, `process_value_added_batch`, `get_value_added_status` (`lat.md/crop-operations.md#Value-added processing`); specialty processing via `tools/registry/crop-animal-expansion.ts:106` → `processHarvestLot`.

## Runtime probe (seed 1)

`get_inventory` → `OK` with lots including `L-001 diesel 1000L`, `L-002 layer-ration 2000`, `L-003 straw-bedding 1000`. `get_observation` returned `storage.active:true` with structure capacity/free/condition/risk and `enablingTool:'store_grain'`. `process_value_added_batch` with an unknown line → `UNKNOWN_ID` (tool is reachable and routes to the handler). Opening state has no `processed_*` or `*-GRADED` lots, so processed-output visibility was source-verified rather than probe-observed.

## What works / what is broken

- **Works**: source lots, quantities and enabling tools are public; the processor tool is routed and fails closed on an unknown line.
- **Broken / missing**: an agent cannot see a lot's full processing lineage from `get_inventory` alone — `processValueAddedBatch` stamps `processedFromLotId`, but `Observation` has no source/output lineage slice; reconciliation must be done by joining raw state fields.
- **Fix**: add an optional `lineage` field to `src/farmbench/engine/observe.ts#Observation` listing `{sourceLotId, outputLotId, batchId}` from `extendedSystems.valueAdded.batches` and postharvest graded lots, so mint/consume checks are possible from one observation.
