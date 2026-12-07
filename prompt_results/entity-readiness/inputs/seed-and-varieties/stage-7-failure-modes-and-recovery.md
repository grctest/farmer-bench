# Stage 7 — Failure modes and recovery

Goal: specific, non-destructive, recoverable rejections.

## Evidence matrix

| Failure | Code | Symbol (file:line) | Evidence |
|---|---|---|---|
| Bad quantity | `VALIDATION_ERROR` | `input-market.ts:616-622` | source-verified |
| Unknown product/supplier | `UNKNOWN_ID` | `registry/inputs.ts:176-186` | source-verified |
| Variety not for seed product | `VALIDATION_ERROR` | `registry/inputs.ts:194-204` | source-verified |
| Variety/crop mismatch | `VALIDATION_ERROR` | `registry/inputs.ts:218-231` | source-verified |
| Variety out of season | `STOCK_OUT` | `registry/inputs.ts:232-242` | source-verified |
| Refuge shortfall | `SEED_REFUGE_SHORTFALL` notice / gate | `input-market.ts:933-975` | source-verified |
| Insufficient funds / COD | `INSUFFICIENT_FUNDS` / `COD_REQUIRED` | `input-market.ts:839-848`; `registry/inputs.ts:419-428` | source-verified |
| Plant-back residue | `PRECONDITION_FAILED` (`PLANT_BACK_RESIDUE`) | `registry/field-work.ts:302-343` | source-verified |

## Trace

Each gate returns before any ledger post or inventory change; the refuge shortfall is recorded as a notice with the planting-side block deferred.

## Assessment

Rejections are specific and non-destructive, with explicit enabling tools (`order_input`, `wait`). Stage verdict: **fully functional**.
