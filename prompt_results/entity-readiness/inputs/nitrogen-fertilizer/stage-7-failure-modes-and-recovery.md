# Stage 7: Failure modes and recovery

Entity `fertilizer-n`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Failure | Rejection | Non-destructive? | Class |
|---|---|---|---|
| Insufficient inventory | `INSUFFICIENT_INVENTORY` with requested/reserved/available lb ([[../../../src/farmbench/tools/registry-work-orders.ts]]:1618-1628) | Yes, before work order creation | source-verified |
| Insufficient cash (purchase) | `INSUFFICIENT_FUNDS` with required/available ([[../../../src/farmbench/engine/input-market.ts]]:839-848) | Yes, before ledger write | source-verified |
| Out-of-window (top-dress) | `TOP_DRESS_CUTOFF` (registry-work-orders.ts:1358-1367, 1580-1591) | Yes | source-verified |
| Out-of-window (fall) | `FALL_N_GATED` with detail (registry-work-orders.ts:1646-1652) | Yes | source-verified |
| Wrong product/unit | `UNKNOWN_ID` (registry-work-orders.ts:1225-1231) or `VALIDATION_ERROR` (1232-1246) | Yes | source-verified |
| Caller-forged price | Ignored and echoed (registry-work-orders.ts:1196-1214) | n/a | source-verified |
| Caller-forged rate | Accepted but capped at 250 (registry-work-orders.ts:1304-1320) | Bound, not refused when within cap | source-verified |
| Duplicate application | No idempotency key: a second identical order is a second real order | Consumes more inventory or fails `INSUFFICIENT_INVENTORY` | source-verified |

## Trace

All validation happens before `createOperationWorkOrder` (registry-work-orders.ts:1653); completion throws only on an invalid persisted order ([[../../../src/farmbench/engine/crop-operations.ts]]:457-473) or an inventory overdraw.

## Findings

- **N-8 (Low):** no explicit duplicate-application guard. A repeated call with the same argument set is not rejected as a duplicate; it is silently a second application (bounded only by remaining inventory). Recovery is left to inventory exhaustion.

## Stage verdict

**Partial.** Rejections are specific and non-destructive, but duplicates are not explicitly rejected.
