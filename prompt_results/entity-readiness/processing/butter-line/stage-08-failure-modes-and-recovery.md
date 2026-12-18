# Stage 8 — Failure modes and recovery (butter)

Verdict: **Partially functional** (F-05, F-09, F-10, plus F-03/F-08 from other stages). All claims **source-verified**.

## Guard matrix

| Required case | Code / behavior | Non-destructive? | Recovery | Class |
|---|---|---|---|---|
| Insufficient raw lot | `UNKNOWN_ID` (no such lot) or `INVALID_QUANTITY` (`source.quantity <= 0`, `value-added-processing.ts:898-909`, `:1036-1038`); sale side `INSUFFICIENT_INVENTORY` (`markets.ts:192-194`) | Yes — returns unchanged `state` | Produce a real milk lot via `manage_livestock action:collect product=milk unit=kg` | source-verified |
| Six-line cap | `RECORD_CAP_EXCEEDED` (`:752-754`); invariant enforces `<= MAX_PROCESSING_LINES` (`invariants-extra.ts:961-969`) | Yes | Decommission/release a line or operate within six; no tool currently exposes the engine decommission helper (F-09) | source-verified |
| Caller-supplied price | Price keys filtered from provider schema (`input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS`) and echoed in `ignoredArgs` (`value-added-processing.ts:159-164`, `markets.ts:942-947`, `market-channels.ts:924-932`) | Yes | Omit the price; register is authoritative | source-verified |
| Stale / expired lot | `EXPIRED_PRODUCT` at intake for a graded raw lot (`:903-908`) and at sale via `finishedGoodSaleGate` (`:634-640`); Night write-down at 45 days (`:1206-1208`, `:1221-1232`) | Yes — no cash/lot minted on refusal | `dispose_expired_finished_good` (`:1308-1382`); status/alerts disclose it | source-verified |
| Blocked lien sale | `SALE_REQUIRES_LIEN_RELEASE` — `sell_product` via `lienSaleGuard(..., lot.id)` (`markets.ts:208-211`); `sell_direct` via `lienSaleStatusForLot(lot.id)` (`market-channels.ts:818-825`); `sell_structure` marks the covenant and names `pay_off_lien`/`release_lien` (`structures.ts:...`) | Yes | `pay_off_lien` / `release_lien` — **CF2 resolved** | source-verified |
| Duplicate batch | No idempotency key: a retry on a partially consumed raw lot creates a second `VAL-BATCH-*` and charges labour/energy again (`:887-1190`) | Mostly safe (inventory/ledger are balanced) but not idempotent | None — F-02 | source-verified |
| Capacity exhausted | `CAPACITY_EXCEEDED` with `remainingKg` and `minimumBatchKg` (`:960-970`, `:981-1010`) | Yes | Process the remainder on a later day; `processedDayKey` resets daily (`:955-959`) | source-verified |
| Batch record cap | `RECORD_CAP_EXCEEDED` (`MAX_PROCESSING_BATCHES = 24`, `:290-291`, `:972-974`); pruned when output lots are sold/disposed (`:721-731`) | Yes | Sell or dispose an expired batch to free a slot | source-verified |
| Insufficient cash for processing | `INSUFFICIENT_FUNDS` (`:1029-1031`) | Yes | `borrow_operating_line` (enabling tool named by sale labour paths) | source-verified |
| No provenance | `NO_PROVENANCE` (`:1036-1037`) | State unchanged, **but unregistered code** → dispatcher `HARNESS_ERROR` (`dispatcher.ts:1575-1588`) | Register the code and map it to a specific refusal — F-10 | source-verified |
| Ambiguous identity | line miss and lot miss both return `UNKNOWN_ID` (`:896`, `:899`) | Yes | Agent cannot tell which id to correct — F-05 | source-verified |
| Sell a live-line structure | `PRECONDITION_FAILED` with `enablingTool: 'decommission_processing_line'` (`structures.ts:77-83`) | Yes | **No registered tool with that name** — F-09 | source-verified |

## Complete trace

- **Public tools / schemas:** `build_processing_line`, `process_value_added_batch`, `sell_direct`, `sell_product`, `dispose_expired_finished_good`, `get_value_added_status`.
- **Registration / availability:** each is single-registered; rejection codes are returned as tool envelopes, not thrown exceptions.
- **Handler / dispatcher boundary:** `runner/dispatcher.ts#invokeToolCore` checks `isKnownToolCode(result.code)`; unknown codes become `HARNESS_ERROR` with `harness: true` (`:1575-1588`) — this is why F-10 matters.
- **Engine mutation on success only:** all guards precede `postLedgerEntry`, `consumeInventoryQuantity` and lot minting; failed calls return the input `state` object.
- **Scheduler / Night:** `advanceProcessingNight` supplies the recovery-triggering notices; disposal is synchronous.
- **Persisted state / invariant:** `assertValueAddedState` bounds lines/batches and validates ids/sequences; no rejection path writes partial state.
- **Observation / alert:** status and `valueAddedAlerts` disclose capacity, age, expiry and enabling tools; F-08 is the one misleading hint at a sale outlet.
- **Ledger / NAV:** no guard path mints cash or lots; disposal posts a balanced once-keyed write-off plus `LOT_DISPOSAL_COST_CENTS`.
