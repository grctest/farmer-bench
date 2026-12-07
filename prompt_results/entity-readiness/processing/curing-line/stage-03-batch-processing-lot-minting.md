# Stage 3 - Batch processing and lot minting

`processValueAddedBatch` draws a real raw meat lot, applies the 0.72 yield, and mints a `processed_curing` lot with `VAL-LOT-…`/`VAL-BATCH-…` ids. Caller quantity and price are not accepted.

## Evidence matrix

| Gate | Tool/action | Symbol | Evidence | Result |
|---|---|---|---|---|
| Exposed | `process_value_added_batch` | tool entry | `src/farmbench/tools/registry/value-added-processing.ts:96-150` | Pass |
| Reachable | input gate | `rawInputProductId` / aliases | `value-added-processing.ts:644-653` | Pass |
| Executed | capacity | per-line daily kg counter | `value-added-processing.ts:678-733` | Pass |
| Executed | yield | `outputKg = floor(consumedKg*0.72*1000)/1000` | `value-added-processing.ts:734-742` | Partial |
| Executed | ids | `VAL-BATCH`/`VAL-LOT` via `nextSequenceAfter` | `value-added-processing.ts:780-806` | Pass |
| Effective | price authority | caller grade/price in `ignoredArgs` | `tools/registry/value-added-processing.ts:133-146` | Pass |
| Settled | ledger | cost posted inventory/cash | `value-added-processing.ts:811-830` | Pass |

## Trace

- Raw lot must exist, have positive quantity and a valued `valueCents` basis (`NO_PROVENANCE` otherwise) (`value-added-processing.ts:630-632,761-763`).
- Consumed kg is computed from the lot unit via `rawLotQuantityKg`; capacity is `90` kg/day per line tracked in `processedTodayKgByLine` (`value-added-processing.ts:678-733`).
- Output lot product is `processed_${line.kind}` = `processed_curing`; grade is `profile.grade` = `cured` for non-flower input (`value-added-processing.ts:841-850`).
- The caller cannot set quantity or price: `grade`, `priceCents`, `priceCentsPerKg`, `valueCents` are echoed as `ignoredArgs` (`tools/registry/value-added-processing.ts:133-146`).

## Findings

- **CUR-02 (Low):** `outputKg` is a three-decimal kilogram figure, not an integer kilogram quantity, so the output lot `quantity` can be fractional (`value-added-processing.ts:734-735`). The prompt's "integer kilograms" premise does not hold.
- **CUR-06 (Low):** no explicit idempotency key; a retried call on a partially consumed lot mints a second batch and consumes more raw. This is bounded by capacity and raw availability but is not a dedupe path.

## Verdict

Partially functional: real batch state and lot minting work, quantity is not integer.
