# Stage 6 - Postharvest interaction

Raw-lot value reaches the butter batch; raw grade does not. The 7-day postharvest window is a capacity-ledger retention bound, not a batch gate.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Value reaches batch | output value = consumed lot value + cost | `value-added-processing.ts:761-773` | source-verified |
| Grade reaches batch | **not propagated**; grade = `artisan` profile | `value-added-processing.ts:844-850` | source-verified |
| Postharvest family | wash_pack, hydro_cooler, forced_air_cooler, grader_sizer, flower_grading | `postharvest.ts:45-101` | source-verified |
| Butter input | `milk` from the dairy enterprise, not a postharvest line | `value-added-processing.ts:78-79`, `:250` | source-verified |
| Window role | prunes `processedKg` day keys only | `postharvest.ts:167`, `:294-321` | source-verified |
| NAV once | structure + inventory | `scoring.ts:565-590` | source-verified |

## Trace

- Graded lots keep their crop `productId` and book the packhouse premium into `valueCents`, which would flow into a produce-based batch; butter uses milk, so the postharvest family does not feed it directly.
- Lineage rows link source → output (`observe.ts:2622-2648`).

## Findings

- F-BUTTER-03 (Medium): raw grade not propagated to the finished lot.
- F-BUTTER-05 (Low): prompt premise about `POSTHARVEST_LINES`/window is stale.

## Stage verdict

Partially functional.
