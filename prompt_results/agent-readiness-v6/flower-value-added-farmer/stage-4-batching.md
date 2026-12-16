# Stage 4 — Bouquet/wreath/dry batching

**Verdict: partially functional.** The three flower lines exist and mint positive processed lots, but mass-denominated batching loses the bunch identity and the product catalog has no rows for the outputs.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `process_value_added_batch` (`valueAddedToolEntries`) | source-verified |
| Reachable | pass | line built, raw input in stock, capacity left | source-verified |
| Executed | pass | `processValueAddedBatch` (`value-added-processing.ts`) consumes raw, charges labour/energy, mints `processed_<line>` | source-verified |
| Effective | partial | bouquet/wreath/dried_flowers all read `flower` inputs and yield ratios; batch quantity is kg after `rawLotQuantityKg` converts bunches by catalog net weight (VA-3) | source-verified |
| Observable | pass | batch result with yield, cost, lot id |
| Settled/durable | pass | rejection rolls back; bounded batches; labour at `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` |

## Trace

- Engine: `PROCESSING_LINES` (157-199), `rawInputProductId` (247), `rawLotQuantityKg` (268-282), `MAX_PROCESSING_BATCHES` (291), `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE`.
- Tool: `valueAddedToolEntries` (`registry/value-added-processing.ts`).
- Persisted state: batches, finished lots, raw inventory.

## Notes

- The three lines mint `processed_bouquet`, `processed_wreath`, `processed_dried_flowers` with positive quantities.
- VA-3: raw stems are counted in bunches; the batch converts to kg via `flowerBunchesToPounds` and `LB_PER_KG`. The conversion is explicit and deterministic, but the finished lot is no longer integer-bunch attributable.
- Integer kg validation applies to kg-denominated inputs; a bunch lot is converted before the check, so no fractional bunch is possible.
