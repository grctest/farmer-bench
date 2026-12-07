# Stage 6 - Postharvest interaction

The raw lot's booked value reaches the batch, but for meat the raw lot's grade/quality does not: the cured lot is stamped with the line grade.

## Evidence matrix

| Gate | Tool/action | Symbol | Evidence | Result |
|---|---|---|---|---|
| Effective | provenance | `consumedValueCents` from source | `value-added-processing.ts:761-773` | Pass |
| Effective | quality | grade from source only for flower | `value-added-processing.ts:845-853` | Partial |
| Reachable | postharvest chain | `POSTHARVEST_LINES`, `processHarvestLot` | `src/farmbench/engine/postharvest.ts:45-101,433-666` | Separate |

## Trace

- Output value = consumed source value + weaned premium + transformation cost (`value-added-processing.ts:768-773`).
- Grade: `flowerSource && source.grade != null ? source.grade : profile.grade`, so a meat/produce lot always becomes `cured` regardless of its prior postharvest grade or storage quality (`value-added-processing.ts:845-853`).
- The postharvest line chain exists in parallel (`postharvest.ts:45-101`) but `processValueAddedBatch` does not read a postharvest line's grade, temperature or shelf-life state.

## Findings

- **CUR-01 (Medium):** raw meat lot quality/grade is discarded at curing; only booked value crosses. A premium graded carcass and a plain meat lot produce the same `cured` grade, so the postharvest quality interaction is not consequential.

## Verdict

Partially functional: value provenance works; quality provenance does not.
