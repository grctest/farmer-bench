# Stage 3 - Batch processing and lot minting

`process_value_added_batch` consumes a real raw milk lot within daily capacity, applies the 0.045 butter yield, and mints one bounded `processed_butter` lot; the caller cannot set quantity or price.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Exposed | entry reads `lineId`, `lotId`, `packaged` | `tools/registry/value-added-processing.ts:96-149` | source-verified |
| Input gate | accepts `milk` only (plus aliases) | `value-added-processing.ts:644-653`, `:246-255` | source-verified |
| Capacity | per-line daily kg counter | `value-added-processing.ts:678-693`, `:873-878` | source-verified |
| Yield | `floor(consumedKg * 0.045 * 1000)/1000`; zero rejects | `value-added-processing.ts:734-742` | source-verified |
| Costs | labour = kg×9×25/60, energy = kg×260 | `value-added-processing.ts:743-753`, `:305` | source-verified |
| Provenance | output value = consumed value + cost | `value-added-processing.ts:761-773` | source-verified |
| Caller-proof | price/grade/value args listed as `ignoredArgs` | `tools/registry/value-added-processing.ts:133-146` | source-verified |
| Mint | `VAL-BATCH-{seq}` / `VAL-LOT-{lineId}-{y}-{d}-{seq}` | `value-added-processing.ts:780-806`; `core/ids.ts:226-242` | source-verified |
| Ledger | debit `inventory`, credit `cash` for cost | `value-added-processing.ts:811-830` | source-verified |

## Trace

- Public tool: `process_value_added_batch`.
- Handler: `processValueAddedBatch(state, lineId, lotId, state.clock, packaged)` (`:116-122`).
- Engine mutation: consumes raw units, appends finished lot and batch, updates capacity (`:775-880`).
- Persisted state: inventory + `valueAdded.batches`/`batchSequence`/`processedTodayKgByLine`.
- Ledger/NAV: only the cost crosses the ledger; NAV changes by that cost.
- Invariants: batch cap and day/shelf validity (`invariants-extra.ts:869-879`).

## Notes

- Output mass is fractional to three decimals, allowed for `kg` (`markets.ts:1059-1066`); the prompt's "integer kilograms" is stale for this family.
- Output grade is the fixed `artisan` profile grade (F-BUTTER-03).

## Stage verdict

Fully functional.
