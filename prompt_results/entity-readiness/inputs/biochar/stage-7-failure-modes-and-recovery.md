# Stage 7 — Failure modes and recovery

Goal: each rejection is specific, non-destructive and recoverable.

## Evidence matrix

| Failure | Code | Symbol (file:line) | Evidence |
|---|---|---|---|
| Unknown field | `UNKNOWN_FIELD` | `soil-amendments.ts:232-234` | source-verified |
| Out-of-window | `OUT_OF_WINDOW` | `soil-amendments.ts:235-237` | source-verified |
| Unknown product | `UNKNOWN_PRODUCT` | `soil-amendments.ts:243-245`; `registry/soil-amendments.ts:31-33` | source-verified |
| Record cap | `RECORD_CAP_EXCEEDED` | `soil-amendments.ts:247-249` | source-verified |
| Missing inventory | `MISSING_INVENTORY` | `soil-amendments.ts:290-292` (only when `requireInventory`, never from the public tool) | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS` | `soil-amendments.ts:296-300` | source-verified |
| Duplicate application | idempotent `OK`, cost 0 | `soil-amendments.ts:253-262` | source-verified |

## Trace

All refusals return the original `state` unchanged (`registry/soil-amendments.ts:40-42`) so no ledger or field mutation survives a rejection. Recovery: fix the field/stage/cash and retry; a duplicate retry is an acknowledged no-op.

## Assessment

Rejections are specific and non-destructive. Insufficient inventory cannot be exercised through the public tool because the handler never passes `requireInventory` (`registry/soil-amendments.ts:34-39`); inventory that exists is consumed (see BC-01, invalidated as stated, and NEW-01). Stage verdict: **fully functional** for reachable failures; the missing-inventory path is dormant.
