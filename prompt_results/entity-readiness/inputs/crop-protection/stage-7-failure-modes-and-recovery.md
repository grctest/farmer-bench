# Stage 7 — Failure modes and recovery

Goal: specific, non-destructive, recoverable rejections.

## Evidence matrix

| Failure | Code | Symbol (file:line) | Evidence |
|---|---|---|---|
| Insufficient inventory | `QUEUED` (`INSUFFICIENT_INVENTORY`) | `registry-work-orders.ts:1998-2012` | source-verified |
| Expired stock | `EXPIRED_STOCK` | `registry-work-orders.ts:2013-2026` | source-verified |
| Max rate | `LABEL_RATE_EXCEEDED` | `registry/field-work.ts:405-421` | source-verified |
| Duplicate | `DUPLICATE_SPRAY` | `registry/field-work.ts:422-442` | source-verified |
| Setup bounds | `SPRAYER_SETUP_OUT_OF_BOUNDS` | `registry-work-orders.ts:1950-1972` | source-verified |
| Tank mix | `TANK_MIX_TOO_LARGE` / `TANK_MIX_INCOMPATIBLE` | `registry-work-orders.ts:1973-1989` | source-verified |
| Strict label | `LABEL_VIOLATION` / `INCOMPLETE_TICKET` | `registry-work-orders.ts:1920-1949` | source-verified |
| Plant-back residue | `PRECONDITION_FAILED` | `registry/field-work.ts:302-343` | source-verified |
| Drift | `PRECONDITION_FAILED` | `registry/field-work.ts:385-398` | source-verified |
| Wrong product/unit | `VALIDATION_ERROR` | `registry-work-orders.ts:1808-1820` | source-verified |

## Trace

All refusals return before booking or before consuming inventory; the queued path is recoverable by `order_input` and later activation.

## Assessment

Rejections are specific, non-destructive, and carry enabling tools. Stage verdict: **fully functional**.
