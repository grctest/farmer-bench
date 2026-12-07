# Stage 6 - Postharvest interaction

The raw lot's persisted quality feeds the grade, and the line family is the postharvest chain itself.

## Evidence matrix

| Gate | Symbol | Evidence | Result |
|---|---|---|---|
| Quality | `postharvestProduceGrade(lot, lineGrade)` | `src/farmbench/engine/postharvest.ts:106-125` | Pass |
| Storage truth | `lot.storageQuality`, `bruisePct` | `postharvest.ts:110-124` | Pass |
| Window | retained day keys | `postharvest.ts:167-177` | Pass |

## Trace

- Grade ceilings come from persisted holding loss, bruise and chilling; a caller label cannot upgrade (`postharvest.ts:110-124`).
- `POSTHARVEST_PROCESSING_WINDOW_DAYS` bounds retained capacity counters, not quality.

## Verdict

Fully functional: raw quality reaches the graded lot from state.
