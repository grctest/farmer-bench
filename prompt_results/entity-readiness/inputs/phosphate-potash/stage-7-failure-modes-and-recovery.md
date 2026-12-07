# Stage 7: Failure modes and recovery

Entity `fertilizer-p2o5` / `fertilizer-k2o`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Failure | Rejection | Non-destructive? | Class |
|---|---|---|---|
| Insufficient inventory | `INSUFFICIENT_INVENTORY` with requested/reserved/available lb ([[../../../src/farmbench/tools/registry-work-orders.ts]]:1618-1628) | Yes, before order creation | source-verified |
| Insufficient cash (purchase) | `INSUFFICIENT_FUNDS` ([[../../../src/farmbench/engine/input-market.ts]]:839-848) | Yes, before ledger write | source-verified |
| Wrong crop/unit | `UNKNOWN_ID` / `VALIDATION_ERROR` (registry-work-orders.ts:1225-1246) | Yes | source-verified |
| Caller-forged price | Ignored and echoed (registry-work-orders.ts:1196-1214) | n/a | source-verified |
| Caller-forged rate | Accepted but capped at 300 (registry-work-orders.ts:1304-1320) | Bound | source-verified |
| Out-of-window | P/K have no stage cutoff; only `deferredNutrientGuidance` (nutrient-timing.ts) | Advisory only | source-verified |
| Duplicate application | No idempotency key; bounded by inventory reservation | Consumes more or fails `INSUFFICIENT_INVENTORY` | source-verified |

## Trace

Validation precedes `createOperationWorkOrder` (registry-work-orders.ts:1653); completion throws only on an invalid persisted order ([[../../../src/farmbench/engine/crop-operations.ts]]:457-473).

## Findings

- **PK-6 (Low):** no P/K application-window gate or duplicate guard; both are advisory/inventory-bounded only.

## Stage verdict

**Partial.** Rejections are specific and non-destructive; windows and duplicates are unguarded.
