# Stage 8 - Failure modes and recovery

Guard paths return specific codes without mutating state.

## Evidence matrix

| Case | Code | Evidence | Result |
|---|---|---|---|
| Unknown line/lot | `UNKNOWN_ID` | `postharvest.ts:442-448` | Pass |
| Insufficient raw | `INVALID_QUANTITY` | `postharvest.ts:449-451,541` | Pass |
| Eight-line cap | `RECORD_CAP_EXCEEDED` | `postharvest.ts:367-369` | Pass |
| Wrong crop (flower line) | `NON_ORNAMENTAL_LOT` | `postharvest.ts:483-485` | Pass |
| Caller price | no price arg | `crop-animal-expansion.ts:111-129` | Pass |
| Stale lot | `EXPIRED_PRODUCT` (sell_direct only) | `value-added-processing.ts:351-353` | Partial |
| Lien | `SALE_REQUIRES_LIEN_RELEASE` | `markets.ts:176-179` | Pass |
| Duplicate pass | `ALREADY_GRADED` | `postharvest.ts:455-468` | Pass |

## Findings

- Stale-lot rejection is only consistent on `sell_direct` (see PH-A).

## Verdict

Partially functional: all processing guards are specific, but stale-lot sale rejection is not uniform across outlets.
