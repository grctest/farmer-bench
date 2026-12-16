# Stage 1 - Orientation

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Inventory lots with ids, units, quantities and provenance are published by `get_inventory` (`src/farmbench/tools/registry/observe.ts` / `src/farmbench/tools/registry/storage.ts`) and the observation's storage slice
  (`src/farmbench/engine/observe-views-slices.ts`).
- Processing tools are registered: `process_value_added_batch` and
  `dispose_expired_finished_good`
  (`src/farmbench/tools/registry/value-added-processing.ts`), wash/pack and
  grading (`src/farmbench/tools/registry/crop-animal-expansion.ts`), digester
  and energy tools (`src/farmbench/tools/registry/diversification.ts`).
- `sell_product`, `sell_direct` and the market-channel tools are the sale surface
  (`src/farmbench/tools/registry/markets.ts`,
  `src/farmbench/tools/registry/market-channels.ts`).
- The observation publishes `valueAdded` when the seam exists
  (observe.ts:4663-4670).

## What is broken or missing

- No single read lists "source lot -> output lot" lineage for a processed batch;
  the batch record exists in state (`valueAdded.batches`) but the tool readout
  is spread across `get_inventory`, status tools and the observation.
- The sale gate a lot will face at each outlet is not shown on the lot row.

## Fix

- Add a `lineage` read (source lot, output lot, batch id, expiry, gate verdict)
  to the processing status tool, and a `saleGates` field to saleable-lot rows.
