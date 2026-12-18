# Stage 8 — Failure modes and recovery

**Verdict: Partial.** Most refusals are specific and non-destructive; one code is unregistered (harness misclassification), one input is ambiguous, and batch processing has no replay guard.

## Evidence matrix

| Guard | Code | Source | Non-destructive / recoverable |
|---|---|---|---|
| Insufficient raw lot | `INVALID_QUANTITY` / `INSUFFICIENT_INVENTORY` | `value-added-processing.ts:909,918`; `markets.ts:192` | Pass — state unchanged. |
| Six-line cap | `RECORD_CAP_EXCEEDED` | `value-added-processing.ts:752-753` | Pass — before posting. |
| Repeat build | `ALREADY_INSTALLED` | `:749-751` | Pass — before posting (CF1 resolved). |
| Caller-supplied price | ignored + echoed | `tools/registry/value-added-processing.ts:159-164`; `market-channels.ts:924-932`; `markets.ts:942-947` | Pass — never used in settlement. |
| No cash (build / process) | `INSUFFICIENT_FUNDS` | `:755-757`, `:1029-1031` | Pass — before posting. |
| Bad product/alias | `UNKNOWN_PRODUCT` | `:745`, `:929` | Pass. |
| Active withdrawal | `WITHDRAWAL_BLOCKED` (intake) / `WITHDRAWAL_ACTIVE` (sale) | `:948`, `:663` | Pass. |
| Stale/expired graded lot intake | `EXPIRED_PRODUCT` | `:903-908` | Pass; enables `dispose_expired_finished_good`. |
| Stale finished lot sale | `EXPIRED_PRODUCT` | `:634-639`; outlets `:877-894`, `markets.ts:239-250` | Pass. |
| Blocked lien sale | `SALE_REQUIRES_LIEN_RELEASE` + `pay_off_lien`/`release_lien` | `market-channels.ts:818-825`; `markets.ts:208-211` | Pass — keyed to resolved lot id (CF2 resolved). |
| Duplicate batch | **none** | `processValueAddedBatch` has no key/replay guard (`:887-1190`) | **Fail (F-03)** — repeat consumes more lot and mints another lot/batch. |
| Unknown line vs lot | both `UNKNOWN_ID` | `:896`, `:899` | **Ambiguous (F-05)** — handler echoes both ids (`tools:143-149`) but does not say which failed. |
| Zero/negative source value | `NO_PROVENANCE` | `:1037` | **Fail (F-02)** — code unregistered in `tool-codes.ts`; dispatcher turns it into `HARNESS_ERROR` (`dispatcher.ts:1575-1587`). |

## Complete trace

- **Public tool/action and schema**: all failure paths are produced by `build_processing_line`, `process_value_added_batch`, `sell_direct`, `sell_product`, `dispose_expired_finished_good`.
- **Registration/availability**: unchanged from stages 2–5.
- **Handler**: rejection branches return the original `state`; the dispatcher classifies via `classifyToolError`/`isKnownToolCode` and `toolStatusForCode`.
- **Engine mutation on rejection**: none (handlers return the unmodified `state`).
- **Scheduler/Night caller**: n/a.
- **Persisted state/invariants**: unchanged on rejection; invariants still hold.
- **Observation/alert**: refusals carry `reason`, `enablingTool`, and `ignoredArgs` where relevant.
- **Ledger/NAV settlement**: no posting on any refusal.
- **Evidence class**: source-verified; the `NO_PROVENANCE`→`HARNESS_ERROR` consequence is traced through `dispatcher.ts` source, not runtime-probed.

Open findings: **F-02 (High, unregistered `NO_PROVENANCE`)**, **F-03 (Medium, no idempotency)**, **F-05 (Low, ambiguous `UNKNOWN_ID`)**. **Resolved since prior audit**: CF1 (`ALREADY_INSTALLED`), CF2 (lien keyed to lot id), CF3 (repeat source-lineage consistency checks at `markets.ts:222-238`), CF5 (single cash-neutral spoilage entry).
