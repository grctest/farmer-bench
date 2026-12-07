# Stage 6 - Postharvest interaction

Canning takes produce, so postharvest grading genuinely feeds the batch through the graded lot's booked value. Raw grade is still not propagated to the finished grade, and the 7-day window is a retention bound, not a gate.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Value reaches batch | output value = consumed lot value + cost | `value-added-processing.ts:761-773` | source-verified |
| Graded lot accepted | graded crop keeps `productId`, maps to `produce` | `value-added-processing.ts:246-255`, `:644-653` | source-verified |
| Postharvest premium | booked into `valueCents` by `processHarvestLot` | `postharvest.ts` `processHarvestLot`; `:45-101` | source-verified |
| Grade reaches batch | **not propagated**; grade = `preserved` profile | `value-added-processing.ts:844-850` | source-verified |
| Window role | prunes `processedKg` day keys | `postharvest.ts:167`, `:294-321` | source-verified |
| Window not a gate | `processValueAddedBatch` never reads it | `value-added-processing.ts:619-915` | source-verified |
| NAV once | structure + inventory | `scoring.ts:565-590` | source-verified |

## Trace

- Path: `process_harvest_lot` grades a crop lot and books a premium; `process_value_added_batch` consumes it and capitalises its value.
- Lineage: `observe.ts:2622-2648`.

## Findings

- F-CANNING-05 (Medium): raw grade/quality not propagated to the finished lot.
- F-CANNING-12 (Low): `POSTHARVEST_PROCESSING_WINDOW_DAYS` is not a batch gate.

## Stage verdict

Partially functional: value interaction real (and more relevant than for dairy lines); grade interaction absent.
