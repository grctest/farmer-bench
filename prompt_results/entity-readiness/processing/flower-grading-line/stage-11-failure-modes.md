# Stage 11 - Failure modes and recovery

Each guard returns a specific, non-destructive code with a disclosed next tool where relevant.

## Evidence matrix

| Case | Code | Evidence | Result |
|---|---|---|---|
| Insufficient cash | `INSUFFICIENT_FUNDS` | `src/farmbench/engine/postharvest.ts:370-372,535-537` | Pass |
| Capacity | `CAPACITY_EXCEEDED` | `postharvest.ts:511-526` | Pass |
| Wrong crop | `NON_ORNAMENTAL_LOT` | `postharvest.ts:483-485` | Pass |
| Caller-forged grade/price | ignored | `postharvest.ts:583-585`; `market-channels.ts:855-859` | Pass |
| Over-capacity batch | `CAPACITY_EXCEEDED` | `postharvest.ts:499-526` | Pass |
| Duplicate pass | `ALREADY_GRADED` | `postharvest.ts:455-468` | Pass |
| Stale shelf life | `EXPIRED_PRODUCT` (sell_direct only) | `value-added-processing.ts:351-353` | Partial |
| Rejected cull sale | cull outlet gate | `market-channels.ts:184` | Pass |
| Warm/skipped cool | no guard | `postharvest.ts:433-666` | Fail |

## Findings

- Warm/skipped cool is not a guardable state because cooling is not a stage of the line (FG-C).
- Stale graded lots are only gated on `sell_direct`; see the postharvest-lines audit PH-A.

## Verdict

Partially functional: most guards are specific; cooling has no guard because it is unbound.
