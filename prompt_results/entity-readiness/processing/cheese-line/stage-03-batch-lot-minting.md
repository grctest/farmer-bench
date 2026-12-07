# Stage 3 - Batch processing and lot minting

`process_value_added_batch` consumes a real raw lot within the daily capacity, applies the 0.11 cheese yield, and mints one bounded `processed_cheese` lot with `VAL-LOT-…`/`VAL-BATCH-…` ids; the caller cannot set the quantity or the price.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Exposed | single entry, phase `M/A/E`; reads `lineId`/`line_id`, `lotId`/`lot_id`, `packaged` | `registry/value-added-processing.ts:96-149` | source-verified |
| Reachable | no prerequisite; requires an owned line and a positive raw lot | `registry.ts:747-771`; `value-added-processing.ts:626-643` | source-verified |
| Input gate | accepts `milk` (and aliases) only; else `UNKNOWN_PRODUCT` | `value-added-processing.ts:644-653`, `:246-255` | source-verified |
| Line lookup | unknown line/lot returns `UNKNOWN_ID` | `value-added-processing.ts:626-632` | source-verified |
| Capacity | per-line daily kg counter; `CAPACITY_EXCEEDED` when exhausted | `value-added-processing.ts:678-693`, `:873-878` | source-verified |
| Yield | `outputKg = floor(consumedKg * 0.11 * 1000)/1000`; `INVALID_QUANTITY` if 0 | `value-added-processing.ts:734-742` | source-verified |
| Costs | labour = consumedKg×18×25/60, energy = consumedKg×420 | `value-added-processing.ts:743-753`, `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` `:305` | source-verified |
| Provenance | output value = consumed lot value + cost; no provenance → `NO_PROVENANCE` | `value-added-processing.ts:761-773` | source-verified |
| Caller-proof | `grade`, `priceCents`, `priceCentsPerKg`, `valueCents` echoed as `ignoredArgs`, never read | `registry/value-added-processing.ts:133-146` | source-verified |
| Mint | `VAL-BATCH-{seq}` and `VAL-LOT-{lineId}-{y}-{d}-{seq}`; `batchSequence` high-water retained | `value-added-processing.ts:780-806`, `src/farmbench/core/ids.ts:226-242` | source-verified |
| Ledger | debit `inventory`, credit `cash` for the transformation cost only | `value-added-processing.ts:811-830` | source-verified |
| Chain audit | records the value-added production duty as complete | `value-added-processing.ts:834-889` | source-verified |

## Trace

- Public tool/action: `process_value_added_batch` (`registry/value-added-processing.ts:99`).
- Schema: `lineId`, `line_id`, `lotId`, `lot_id`, `packaged`, plus shared keys (`input-schema-fallbacks.ts:245-250`, `:1038`).
- Handler: `processValueAddedBatch(state, lineId, lotId, state.clock, packaged)` (`:116-122`).
- Engine mutation: consumes raw units via `consumeInventoryQuantity`, appends a finished lot and a batch record, updates the capacity counter (`:775-880`).
- Night/scheduler: none for this synchronous action.
- Persisted state: `inventory` finished lot + `extendedSystems.valueAdded.batches`/`batchSequence`/`processedTodayKgByLine`.
- Observation: lot and batch are visible in `get_value_added_status` and in lineage (`observe.ts:2622-2648`).
- Ledger/NAV: only the cost crosses the ledger; raw value is transferred inside the same `inventory` account, so NAV changes by exactly the posted cost.
- Invariants: batch count `<= 24`, produced day 1..365, shelf life `>= 1` (`invariants-extra.ts:869-879`).

## Findings

- The prompt states the minted lot has "integer kilograms". Source floors to **three decimals** (`:734-735`) and `assertSaleAmounts` explicitly allows fractional mass in `kg` (`markets.ts:1059-1066`). This is intentional ("Continuous mass units may be fractional", `lat.md/crop-operations.md:96`), so the prompt claim is stale, not a code defect (F-CHEESE-05 companion note).
- The output grade is the fixed profile grade `artisan`, not derived from the raw lot grade (stage 6 / F-CHEESE-03).

## Stage verdict

Fully functional for the batch/mint contract.
