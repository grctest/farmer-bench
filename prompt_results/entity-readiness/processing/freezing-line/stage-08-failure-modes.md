# Stage 8 - Failure modes and recovery

Rejections are specific and non-destructive; gaps are the absent duplicate-batch idempotency and the missing enabling tool on a blocked `sell_product`.

## Evidence matrix

| Scenario | Behaviour | Source symbol (file:line) | Class |
|---|---|---|---|
| Insufficient raw lot | `INVALID_QUANTITY` | `value-added-processing.ts:632`, `:641-643` | source-verified |
| Six-line cap | `RECORD_CAP_EXCEEDED` | `value-added-processing.ts:555-557` | source-verified |
| Caller price | echoed `ignoredArgs` | `tools/registry/value-added-processing.ts:133-146` | source-verified |
| Stale lot | `EXPIRED_PRODUCT`; dispose path | `value-added-processing.ts:443`, `:1003-1077` | source-verified |
| Lien sale | `SALE_REQUIRES_LIEN_RELEASE` + `release_lien` | `market-channels.ts:742-758` | source-verified |
| Duplicate batch | **no guard** | `value-added-processing.ts:619-915` | source-verified |
| Capacity | `CAPACITY_EXCEEDED` with data | `value-added-processing.ts:684-693` | source-verified |
| Funds | `INSUFFICIENT_FUNDS` | `value-added-processing.ts:754-756` | source-verified |
| No provenance | `NO_PROVENANCE` | `value-added-processing.ts:761-763` | source-verified |
| Withdrawal | `WITHDRAWAL_BLOCKED` / `WITHDRAWAL_ACTIVE` | `value-added-processing.ts:663-672`, `:457-467` | source-verified |
| sell_product blocked | no `enablingTool` | `markets.ts:865-867` | source-verified |

## Analysis

- Failures return the unchanged state; no cash or lots are minted.
- F-FREEZING-07 (Low): retries are bounded by capacity/stock but not idempotent.
- F-FREEZING-04 (Medium): a spoiled first lot blocks the product sale without a hint.

## Stage verdict

Partially functional.
