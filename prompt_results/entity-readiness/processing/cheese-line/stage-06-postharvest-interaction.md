# Stage 6 - Postharvest interaction

Raw-lot quality reaches the cheese batch only through the consumed lot's booked value; the finished grade is the fixed line profile, not the raw lot's grade. The postharvest processing window is a capacity-ledger retention window, not a gate on feeding a batch.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Raw quality reaches batch | output value = consumed lot value + cost; consumed value is the lot's persisted `valueCents` | `value-added-processing.md` stage 3; `value-added-processing.ts:761-773` | source-verified |
| Raw grade reaches batch | **not propagated**: output grade is `profile.grade` (`artisan`) for non-flower lots | `value-added-processing.ts:844-850` | source-verified |
| Postharvest lines | separate family `wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer`, `flower_grading` | `src/farmbench/engine/postharvest.ts:45-101` | source-verified |
| Graded raw lot accepted | graded crop lot keeps its crop `productId`, so it maps to `produce` and is accepted by canning/freezing; cheese/butter need `milk` | `value-added-processing.ts:246-255`, `:644-653` | source-verified |
| Postharvest premium | graded lot books the packhouse premium into `valueCents`, which flows into the batch | `postharvest.ts` `processHarvestLot`; `value-added-processing.ts:764-773` | source-verified |
| Processing window | `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` used only to prune `processedKg` day keys | `postharvest.ts:167`, `:294-321` | source-verified |
| Window is not a batch gate | `processValueAddedBatch` never reads the window or the postharvest seam | `value-added-processing.ts:619-915` | source-verified |
| NAV once | line counted once via structures; finished lot via inventory | `scoring.ts:565-590` | source-verified |

## Trace

- Interaction path: postharvest lines grade a crop lot (`processHarvestLot`), increasing its persisted value; a later `process_value_added_batch` consumes that lot and capitalises its value into the finished lot.
- For cheese specifically, the raw input is `milk`, which comes from the dairy enterprise, not from a postharvest line. Postharvest lines only matter for produce-based lines (canning, freezing) or as a general quality source.
- Observation: lineage rows link source lot to output lot (`observe.ts:2622-2648`).
- Persisted state: `processedFromLotId` on the finished lot (`value-added-processing.ts:854`).

## Findings

- **F-CHEESE-03 (Medium):** raw grade/quality is not carried to the finished lot. A graded `A` raw lot and an ungraded raw lot of equal value produce identical `artisan` cheese; only value differs. If the design intends grade to propagate, `processValueAddedBatch` should derive the finished grade from `source.grade`/storage quality rather than `profile.grade`.
- **F-CHEESE-05 (Low):** the prompt's premise that `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` gates batch input is inaccurate; it is the `processedKg` retention window (`postharvest.ts:162-177`, `:294-321`).

## Stage verdict

Partially functional: value-based interaction is real; grade-based interaction is absent; the window premise is wrong.
