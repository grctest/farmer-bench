# Stage 8 — Failure modes and recovery

Verdict: **Partial** — most refusals are specific, non-destructive and recoverable, but the advertised line-release path is a phantom tool (High F-02), duplicate batches are not refused (Medium F-03) and two unknown-id cases are ambiguous (Low F-06). All current claims **source-verified**; no runtime probe.

## Evidence matrix

| Required guard | Code / behavior | Non-destructive? | Evidence class | Exact source symbol |
|---|---|---|---|---|
| Insufficient raw lot | `INVALID_QUANTITY` (empty/non-positive), `UNKNOWN_ID` (no such lot), `INSUFFICIENT_INVENTORY` at sale | Yes | source-verified | `value-added-processing.ts:898-909`, `:1036-1038`; `markets.ts:192-194` |
| Six-line cap | `RECORD_CAP_EXCEEDED` before ledger posting | Yes | source-verified | `buildProcessingLine :752-754` |
| Caller-supplied price | Price aliases absent from provider schema; any supplied key echoed in `ignoredArgs`, never settles | Yes | source-verified | `input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS :752-762`; `registry/value-added-processing.ts:159-172`; `markets.ts:942-947`; `market-channels.ts:924-932` |
| Stale lot | `EXPIRED_PRODUCT` at processing intake and at both sale outlets, with a disposal/release hint | Yes | source-verified | `value-added-processing.ts:900-908`, `:634-640`; `market-channels.ts:876-894`; `markets.ts:239-250` |
| Blocked lien sale | `SALE_REQUIRES_LIEN_RELEASE` keyed to the resolved lot id, with `pay_off_lien`/`release_lien` | Yes | source-verified | `markets.ts:208-211`; `market-channels.ts:766-768`, `:818-820`; `lender.ts#lienSaleGuard` |
| Duplicate batch | **No idempotency key**: a repeat call consumes more raw lot, mints another lot and reposts cost | **No** | source-verified | `processValueAddedBatch :887-893`, `:1055-1066`, `:1086-1105` (F-03) |
| Line release / salvage | `sell_structure` refuses a live line and names `decommission_processing_line`; **no such tool is registered** | Recovery dead | source-verified | `registry/structures.ts#structureInUse :73-84`, `:218-230`; `registry.ts#TOOL_BY_NAME :908-917` (F-02) |
| Unknown line vs lot | Both return the same `UNKNOWN_ID` with no discriminator | Diagnostic only | source-verified | `processValueAddedBatch :896`, `:899` (F-06) |

## Complete trace

- **Public tool/action and exact schema.** The guard-bearing tools are `build_processing_line`, `process_value_added_batch`, `get_value_added_status`, `dispose_expired_finished_good` (`registry/value-added-processing.ts:85-326`), `sell_direct` (`registry/market-channels.ts:463+`), `sell_product` (`registry/markets.ts:909+`) and `sell_structure` (`registry/structures.ts:189+`). All are single registered entries; no placeholder/shadow registration.
- **Registration / availability predicate.** As in stages 2, 3 and 5; `sell_structure` is a machinery-domain action in M/A/E (`registry/structures.ts:189-196`).
- **Handler.** Rejections return the caller's original `state` object with a specific `code` (`registry/value-added-processing.ts:102-105`, `:139-150`; `markets.ts:939-941`; `market-channels.ts:876-894`). `dispose_expired_finished_good` refuses a fresh lot with `PRECONDITION_FAILED` (`value-added-processing.ts:1324`) and is once-keyed so a repeat cannot double-post disposal (`:1348-1355`).
- **Engine mutation.** Only success paths mutate: build (stage 2), batch (stage 3), sale (stage 5), disposal (stage 4). All rejection paths leave cash, lots, batches and ledger untouched (source-verified by the early `return { state, code }` structure).
- **Scheduler/Night caller.** Spoilage refusals depend on `advanceProcessingNight`/`gradedLotExpired` state written at Night (`labor-system.ts:533`, `value-added-processing.ts:1196-1305`); no guard is evaluated only by a scheduler path that never runs.
- **Persisted state and invariants.** Guard inputs are all persisted: `valueAdded.lines`, `batches`, `processedTodayKgByLine`, `inventory[].quantity/valueCents`, `programsState.applications` liens, `livestock[].treatments`, lot shelf-life stamps. No caller-supplied capacity, grade, price or date is authoritative.
- **Observation/alert.** Every rejection's enabling tool is checked against provider-visible names at observation time (`enabling-tool-integrity.ts#validateRegisteredToolReference`, installed at `registry.ts:972-975`) — except tool-result `enablingTool` fields such as F-02, which are returned directly by the handler and are not normalized by that path.
- **Ledger/NAV settlement.** Rejections post nothing; disposal and spoilage post once (`value-added-processing.ts#disposeExpiredFinishedGood :1326-1355`, `#advanceProcessingNight :1233-1252`).

## Recovery-path analysis

- Recoverable without minting: insufficient raw lot → acquire/harvest a raw lot; capacity → process next day (the remainder stays per `value-added-processing.ts:971-990` and tool description); stale lot → `dispose_expired_finished_good`; lien → `pay_off_lien`/`release_lien`; caller price → remove the key; wrong input → choose an accepted produce alias.
- Not recoverable: a built canning line whose structure must be salvaged or replaced. `sell_structure` refuses while the line is live and names a tool that does not exist; `decommissionProcessingLine` exists as an engine helper (`value-added-processing.ts:836-883`) but has **no live caller**. A second season can keep using the line, but the salvage/replacement path is dead (High F-02).
- Latent (not currently callable): wiring the decommission helper would generate a new `VAL-canning-<year>-<day>-<n>` id from `lines.length + 1` while retaining the old structure row, producing two structures with the same id and tripping `assertUniqueIds` (`state/invariants.ts:1370-1373`) on the next tick. Folded into F-02's fix.

## Resulting findings

- **F-02 (High)** phantom `decommission_processing_line` recovery hint + dead helper.
- **F-03 (Medium)** no batch idempotency key.
- **F-06 (Low)** ambiguous `UNKNOWN_ID` and tool description omitting produce/cwt raw-lot sourcing.

## Limits

- No dispatcher probe was run; rejection codes were read from handlers, not exercised through `invokeTool`.
