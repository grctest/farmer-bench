# Stage 8 - Failure modes and recovery

Most rejection paths are specific, non-destructive and recoverable without minting cash or lots. Two gaps: a "duplicate batch" is not detected as a duplicate (it becomes a second legitimate batch bounded by capacity/raw stock), and a blocked `sell_product` does not name the enabling tool.

## Evidence matrix

| Scenario | Behaviour | Source symbol (file:line) | Class |
|---|---|---|---|
| Insufficient raw lot | `INVALID_QUANTITY` when source quantity/kg is 0 | `value-added-processing.ts:632`, `:641-643` | source-verified |
| Six-line cap | `RECORD_CAP_EXCEEDED` before posting | `value-added-processing.ts:555-557` | source-verified |
| Caller-supplied price | echoed as `ignoredArgs`, never read | `registry/value-added-processing.ts:133-146` | source-verified |
| Stale lot | Night marks spoiled; sale gate returns `EXPIRED_PRODUCT`; dispose available | `value-added-processing.ts:443`, `:1003-1077` | source-verified |
| Blocked lien sale | `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: release_lien` (direct) | `market-channels.ts:742-758` | source-verified |
| Duplicate batch | **no duplicate guard**: a second call consumes more raw lot and charges again | `value-added-processing.ts:619-915` | source-verified |
| Capacity exceeded | `CAPACITY_EXCEEDED` with capacity/remaining data | `value-added-processing.ts:684-693` | source-verified |
| Insufficient funds | `INSUFFICIENT_FUNDS` | `value-added-processing.ts:754-756` | source-verified |
| No provenance | `NO_PROVENANCE` | `value-added-processing.ts:761-763` | source-verified |
| Withdrawal | `WITHDRAWAL_BLOCKED` at processing, `WITHDRAWAL_ACTIVE` at sale | `value-added-processing.ts:663-672`, `:457-467` | source-verified |
| sell_product blocked | error data `{product, quantity}` only - **no enabling tool** | `markets.ts:865-867` | source-verified |

## Trace / analysis

- Rejections return `{state, code, data}` and never mutate state on failure (`ValueAddedResult` `ok:false`, `value-added-processing.ts:518-522`; registry returns `state` unchanged).
- **Duplicate batch (F-CHEESE-06, Low):** there is no idempotency key on `process_value_added_batch`. A retried call after a successful mutation will consume the remaining raw lot and post a second cost. This is bounded by daily capacity and raw-lot quantity, so it does not mint cash or lots, but it is not an idempotent retry. A per-(line, source lot, day) guard or an explicit idempotency token would make retries safe.
- **Blocked product sale (F-CHEESE-02, Medium):** `sell_product` selects the first matching lot (`markets.ts:170-175`). If that lot is spoiled, the gate rejects with `EXPIRED_PRODUCT` and no `enablingTool`, even when a fresh lot of the same product exists. Recovery requires the agent to discover `dispose_expired_finished_good` on its own. `sell_direct` does better (it returns `enablingTool`).

## Stage verdict

Partially functional.
