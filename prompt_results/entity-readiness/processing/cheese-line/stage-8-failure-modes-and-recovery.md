# Stage 8: Failure modes and recovery

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Failure mode | Rejection (exact code) | Non-destructive? | Recovery / enabling tool | Symbol |
|---|---|---|---|---|
| Insufficient raw lot | `INVALID_QUANTITY` / `NO_PROVENANCE` / `INSUFFICIENT_INVENTORY` at collect | Yes (original state returned) | collect more milk (`manage_livestock action:collect`) | `value-added-processing.ts:909,918,1036`; `registry-livestock.ts:1537-1543` |
| Six-line cap | `RECORD_CAP_EXCEEDED` | Yes | decommission an owned line (see F-01 — no public tool) | `value-added-processing.ts:288,752-754` |
| Caller-supplied price | accepted but ignored, echoed in `ignoredArgs` | Yes (no price used) | omit price keys | `registry/value-added-processing.ts:159-164`; `markets.ts:942-947` |
| Stale lot (expired, spoiled) | `EXPIRED_PRODUCT` at intake and sale | Yes | `dispose_expired_finished_good` | `value-added-processing.ts:903-908,634-640`; `registry/value-added-processing.ts:146-148` |
| Blocked lien sale | `SALE_REQUIRES_LIEN_RELEASE` | Yes | `pay_off_lien` / `release_lien` | `markets.ts:208-211`; `market-channels.ts:766,818,1010` |
| Duplicate batch | **No idempotency key** — second call mints a new batch | Partially (no forged cash, but extra capacity/lots consumed) | retry with distinct `batchKey` (F-03) | `value-added-processing.ts:887-893` |
| Phantom decommission path | `sell_structure` refuses with `enablingTool: 'decommission_processing_line'` which is unregistered | Yes (refusal is safe) but **unrecoverable** | register the tool (F-01) | `structures.ts:73-84` |

## Complete trace

- **Public tool / action & schema:** `process_value_added_batch`, `sell_direct`, `sell_product`, `sell_structure`, `dispose_expired_finished_good`; all handler failure paths return the original state object (e.g. `registry/value-added-processing.ts:139-150`, `:102-104`).
- **Registration & availability:** as in stages 2–5; failure codes are registered in `tool-codes.ts#TOOL_RESULT_CODES`/`DOMAIN_REJECTION_CODES`; `toolStatusForCode` maps them to `rejected` not `HARNESS_ERROR`.
- **Handler:** guard order and codes as enumerated in the matrix; every guard returns before any consume/ledger/mint.
- **Engine mutation:** none on rejection; `consumeInventoryQuantity` throws on overdraw but handlers pre-check quantity (`:909,981-1010`); `postLedgerEntry` only after all guards (`:1086-1105`).
- **Scheduler / Night caller:** Night spoilage is recoverable via `dispose_expired_finished_good` whose enabling tool appears in alerts and status (stage 7).
- **Persisted state & invariants:** no state write on rejection; invariants (`assertValueAddedState`, unique ids) protect against duplicate minting once a key is added.
- **Observation / alert:** each rejection carries `code` and often `enablingTool`/`data` reasons; e.g. `CAPACITY_EXCEEDED` includes `remainingKg`, `EXPIRED_PRODUCT` names disposal, lien refusal names pay-off tools.
- **Ledger / NAV settlement:** no cash/inventory movement on any enumerated rejection; the only "duplicate" gap consumes real inputs but posts its own balanced cost entry, so it is not a money mint.
- **Exact source symbol:** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`, `#finishedGoodSaleGate`, `#disposeExpiredFinishedGood`; `src/farmbench/tools/registry/structures.ts#structureInUse`.

## Notes

- Prior CF1–CF5 and CL-01/CL-02 recovery claims are confirmed resolved in source (see `findings-and-fixes.md#Resolved since prior audit`).
- Two recovery defects remain open: **F-01 (High)** phantom decommission tool blocks structure salvage/line release; **F-03 (Medium)** missing batch idempotency key permits double-processing on retry. **F-06 (Low)** makes line-vs-lot rejection ambiguous.
- No runtime probe was run, so the "non-destructive" classification is derived from handler code paths returning the original `state`, not from dispatched calls.
