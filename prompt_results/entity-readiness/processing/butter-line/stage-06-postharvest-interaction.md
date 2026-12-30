# Stage 6 — Postharvest interaction

## Question

Does the raw lot's persisted quality (and any specialty post-harvest line:
`wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer`,
`POSTHARVEST_PROCESSING_WINDOW_DAYS = 7`) feed a butter batch, rather than a caller
label?

## Evidence matrix

| Gate | Tool / source symbol | Evidence class | Result |
|---|---|---|---|
| Raw quality read | `source.grade` → `gradeMultiplier` (`value-added-processing.ts:1133`) and `source.valueCents` (`:1123`) | source-verified | batch receives `sourceGrade`, `sourceValueCents`, and the finished lot receives `preProcessingGrade`; no caller grade is read |
| Source grade propagation | `finishedGrade` (`:1142-1147`) | source-verified | a source with a non-par factor keeps its grade; otherwise the line's static `artisan` grade |
| Raw value | `rawConsumedValueCents = source.valueCents × (consumedUnits / source.quantity)` (`:1126-1131`) | source-verified | book value is the consumed lot's persisted value, never a caller price |
| Postharvest line profile | `POSTHARVEST_LINES` (`postharvest.ts:47`) | source-verified | wash_pack 18%, hydro_cooler 12%, forced_air_cooler 10%, grader_sizer 22%, flower_grading 15% value premium; wash_pack 3% trim loss, grader_sizer 4% |
| Postharvest process | `processHarvestLot` (`postharvest.ts:508`) | source-verified | consumes a lot (capacity-gated), trims loss, mints `<lotId>-GRADED`, stamps a 7-day shelf life, and posts the premium as an `inventory` debit / `other_income` credit |
| Postharvest quality gate | `postharvestProduceGrade` (`postharvest.ts:108`) | source-verified | lowers the line grade by persisted storage loss, bruise and chilling; no caller grade enters |
| Postharvest window | `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` (`postharvest.ts:185`), used in `pruneProcessedDays` (`:320`) | source-verified | bounds the per-day processed-kg map; unrelated to value-added butter capacity |
| Graded-lot intake into butter | `processValueAddedBatch` gate chain (`:961-1010`) | source-verified | a graded milk lot is a normal `milk` kg lot for the butter gate; a spoiled graded lot is refused with `EXPIRED_PRODUCT` |
| Graded lot expiry | `gradedLotSaleGate` / `gradedLotExpired` (`value-added-processing.ts:486`, `:451`) | source-verified | 7-day graded shelf life enforced if the lot is processed/sold as graded |
| Producer/caller isolation | `planting`/harvest grade flows: `harvestGradeForCrop` (`crop-quality.ts`), `postharvestProduceGrade` | source-verified | both derive grade from lot/crop state (PH-02/PH-04 resolved) |

## Trace

- **Input quality**: `processValueAddedBatch` reads the consumed lot's persisted
  `grade` and `valueCents`; it writes `batch.sourceGrade` and
  `lot.preProcessingGrade`, and applies `gradeMultiplier(source.grade)` to the raw
  value. A caller `grade` argument is ignored and echoed (stage 3).
- **Postharvest feed**: because a butter line's input is `milk` (a kg lot), a specialty
  post-harvest line can consume a milk lot: `processHarvestLot` has no product-class
  whitelist, so a `wash_pack` preview on 10 kg of milk would trim 3%, lift the lot
  value by 18%, mint `<lotId>-GRADED` with grade `A`, and post the premium to
  `other_income` / `inventory`. That higher persisted value then becomes the butter
  batch's `sourceValueCents`. The value premium is an accounting transfer, not cash,
  and does not change the butter register sale price.
- **Not applicable**: the butter line itself is not a `POSTHARVEST_LINES` profile, and
  the 7-day `POSTHARVEST_PROCESSING_WINDOW_DAYS` does not bound butter capacity.

## Status

- **Outcome: functional with a caveat (source-verified)**.
- Evidence class: `source-verified` only; runtime unprobed.
- **Finding M-03**: `processValueAddedBatch` scores a dairy lot's grade with the
  generic crop/beef ladder: `gradeMultiplier('premium') = 0.95`,
  `gradeMultiplier('standard') = 0.72` (from `GRADE_DISCOUNTS.standard = 0.28`),
  `gradeMultiplier('utility') = 0.95`. So standard milk loses 28% of its raw value in
  the batch while utility milk loses 5%. The milk `netPriceMultiplier`/milk quality
  ladder is not consulted.
- **Finding L-03**: `processHarvestLot` accepts a milk lot; it is not a produce-only
  gate.
