# Stage 7 — Failure modes and recovery

Goal: specific, non-destructive, recoverable rejections.

## Evidence matrix

| Failure | Code | Symbol (file:line) | Evidence |
|---|---|---|---|
| Unknown field | `UNKNOWN_FIELD` | `soil-amendments.ts:232-234` | source-verified |
| Out-of-window | `OUT_OF_WINDOW` | `soil-amendments.ts:235-237` | source-verified |
| Unknown product | `UNKNOWN_PRODUCT` | `soil-amendments.ts:243-245`; `registry/soil-amendments.ts:31-33` | source-verified |
| Record cap | `RECORD_CAP_EXCEEDED` | `soil-amendments.ts:247-249` | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS` | `soil-amendments.ts:296-300` | source-verified |
| Duplicate | idempotent `OK` | `soil-amendments.ts:253-262` | source-verified |
| Missing inventory | `MISSING_INVENTORY` | `soil-amendments.ts:290-292` (unreachable from public tool) | source-verified |

## Trace

Rejections return the input state unchanged (`registry/soil-amendments.ts:40-42`).

## Assessment

All reachable rejections are specific and non-destructive. The inventory shortage path is dormant because inventory is never required (BI-01). Stage verdict: **fully functional** for reachable failures.
