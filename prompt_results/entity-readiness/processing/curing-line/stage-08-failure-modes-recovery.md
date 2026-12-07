# Stage 8 - Failure modes and recovery

The guard paths return specific, non-destructive codes and do not mint cash or lots.

## Evidence matrix

| Case | Code | Evidence | Result |
|---|---|---|---|
| Unknown line/lot | `UNKNOWN_ID` | `value-added-processing.ts:627-631` | Pass |
| Wrong input | `UNKNOWN_PRODUCT` | `value-added-processing.ts:644-653` | Pass |
| Insufficient raw | `INVALID_QUANTITY` | `value-added-processing.ts:632,641-643` | Pass |
| Capacity | `CAPACITY_EXCEEDED` | `value-added-processing.ts:683-733` | Pass |
| Six-line cap | `RECORD_CAP_EXCEEDED` | `value-added-processing.ts:555-557` | Pass (ambiguous) |
| Caller price | ignored, echoed | `tools/registry/value-added-processing.ts:133-146` | Pass |
| Stale lot | `EXPIRED_PRODUCT` at sale | `value-added-processing.ts:443` | Pass |
| Blocked lien | `SALE_REQUIRES_LIEN_RELEASE` | `markets.ts:176-179` | Pass |
| Duplicate batch | no explicit key | `value-added-processing.ts:619-915` | Partial |

## Trace

- Failure branches return the original state (no mutation) via the tool wrapper (`tools/registry/value-added-processing.ts:123-125`).
- A spoiled lot is recoverable through `dispose_expired_finished_good`, which posts a keyed once-only disposal ledger entry (`value-added-processing.ts:1003-1076`).

## Findings

- **CUR-04 (Low):** `RECORD_CAP_EXCEEDED` is returned both for the six-line cap (`:555`) and the 24-batch cap (`:695`), so an agent cannot tell which limit was hit.
- **CUR-06 (Low):** no duplicate-batch idempotency; recovery relies on capacity/raw exhaustion rather than a dedupe rejection.

## Verdict

Fully functional for the named failure modes; two low-severity clarity gaps.
