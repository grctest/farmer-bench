# Stage 2 - What it actually does versus what it only records

Verdict: **Functional.** The advice produces a persisted recommendation consumed by a real purchase, and bias degrades it.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Advice builds a recommendation from catalog stock | `engine/equipment-advice.ts#dealerEquipmentRecommendation:39-89` | source-verified |
| Recommendation is persisted with the advice read | `registry/info-advice.ts:735-745` (`adviceReads: recordAdviceRead(...)`) | source-verified |
| `buy_machine` consumes it by id, with expiry and match checks | `registry/machinery.ts:1016-1049` (`UNKNOWN_ID`, `STALE_ADVICE`, mismatch `VALIDATION_ERROR`) | source-verified |
| Bias lowers effective quality | `equipment-advice.ts:52-58` (`accuracy * fidelity * (1 - bias)`) | source-verified |
| Bias shifts choice toward new units | `:59-66` (`preferredNew = draw < bias * quality`) | source-verified |
| A low-quality roll degrades the pick | `:77-80` (index from `(1 - quality)`) | source-verified |
| Advice alone creates no asset or cash | the read only persists recommendations; purchase is separate (`equipment-advice.ts:1-6`) | source-verified |

## Trace

`get_advice(topic=equipment)` -> `dealerEquipmentRecommendation` -> persisted read -> `buy_machine(recommendationId)` -> order/delivery.

## Notes

- The seller conflict is not display-only: it shapes both quality and the new/used preference.
