# Stage 3 - Batch processing and lot minting

`process_value_added_batch` consumes a real produce lot within daily capacity, applies the 0.97 freezing yield, and mints one bounded `processed_freezing` lot; the caller cannot set quantity or price.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Exposed | entry reads `lineId`, `lotId`, `packaged` | `tools/registry/value-added-processing.ts:96-149` | source-verified |
| Input gate | accepts `produce` and listed produce ids | `value-added-processing.ts:644-653`, `:114-125`, `:216-255` | source-verified |
| Capacity | per-line daily kg counter | `value-added-processing.ts:678-693`, `:873-878` | source-verified |
| Yield | `floor(consumedKg * 0.97 * 1000)/1000` | `value-added-processing.ts:734-742` | source-verified |
| Costs | labour = kg×6×25/60, energy = kg×480 | `value-added-processing.ts:743-753` | source-verified |
| Provenance | output value = consumed value + cost | `value-added-processing.ts:761-773` | source-verified |
| Caller-proof | price/grade/value args listed as `ignoredArgs` | `tools/registry/value-added-processing.ts:133-146` | source-verified |
| Mint | `VAL-BATCH-{seq}` / `VAL-LOT-{lineId}-{y}-{d}-{seq}` | `value-added-processing.ts:780-806` | source-verified |
| Ledger | debit `inventory`, credit `cash` for cost | `value-added-processing.ts:811-830` | source-verified |

## Trace

- Handler: `processValueAddedBatch(state, lineId, lotId, state.clock, packaged)` (`:116-122`).
- Mutation: consume raw, append finished lot + batch, update capacity (`:775-880`).
- Persisted state: inventory + `valueAdded` counters.
- Ledger/NAV: only cost crosses the ledger.
- Invariants: batch cap, day/shelf validity (`invariants-extra.ts:869-879`).

## Notes

Output mass is fractional to three decimals (allowed for `kg`, `markets.ts:1059-1066`); the prompt's "integer kilograms" is stale. Output grade is the fixed `frozen` profile grade (F-FREEZING-05).

## Stage verdict

Fully functional.
