# Stage 8 — Failure modes and recovery

Evidence frame: seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed). All current claims **source-verified**; runtime **not re-probed**. "Non-destructive" below means the handler returns the original `state` object with no engine call executed — verified statically from the early-return paths, not by a probe.

## Rejection matrix

| Scenario | Code | Exact source | Non-destructive? | Recovery / enabling tool | Finding |
|---|---|---|---|---|---|
| Insufficient raw lot (no matching lot) | `UNKNOWN_ID` | `value-added-processing.ts:899` | Yes (before ledger) | `get_value_added_status` / produce a real lot; code is ambiguous — F-05 | F-05 Low |
| Raw lot quantity ≤ 0 or not convertible to kg | `INVALID_QUANTITY` | `:909`, `:918-920`, `:1012-1017` | Yes | Produce a positive kg lot | — |
| Six-line cap | `RECORD_CAP_EXCEEDED` | `buildProcessingLine` `:752-754` (`MAX_PROCESSING_LINES = 6` at `:288`) | Yes | Decommission an existing line (but see F-02) | F-02 High |
| Active batch cap (24) | `RECORD_CAP_EXCEEDED` | `processValueAddedBatch` `:972-974` (`MAX_PROCESSING_BATCHES = 24` at `:291`) | Yes | Sell/dispose a finished lot to prune batches (`:721-731`) | — |
| Caller-supplied price / grade | no code — echoed in `ignoredArgs` | registry `:159-164`; `markets.ts:942-947`; `market-channels.ts:924-932`; `ECHOED_SOURCE_ARG_KEYS` `:112-116` | Yes | Remove the keys; engine register remains authority | — |
| Stale / spoiled lot at intake or sale | `EXPIRED_PRODUCT` | intake `:903-908`; gate `:634-640`; graded `:486-494` | Yes | `dispose_expired_finished_good` (registry `:146-149`) | — |
| Withdrawal active | `WITHDRAWAL_BLOCKED` (process), `WITHDRAWAL_ACTIVE` (sale) | `:940-949`; `:654-664` | Yes | Wait for withdrawal; `get_food_safety_status` | — |
| No cash for build / transformation | `INSUFFICIENT_FUNDS` | `:755-757`; `:1029-1031` | Yes | `borrow_operating_line` | — |
| No provenance (source book value ≤ 0) | `NO_PROVENANCE` | `:1036-1038` | Yes | Produce a valued raw lot | — |
| Blocked lien sale | `SALE_REQUIRES_LIEN_RELEASE` | `markets.ts:208-211`, `market-channels.ts:815-824` | Yes | `pay_off_lien` / `release_lien` (specialty outlet `:958`) | — |
| Unknown product / line kind | `UNKNOWN_PRODUCT` | `buildProcessingLine` `:744-745`; registry `:98-100`; `:929` | Yes | Use a published line kind | — |
| Duplicate batch | none — second lot minted | engine `:887-1190`; dispatcher `idempotencyKey` `:922-940` | No — consumes more raw, posts more cost | No domain guard; see F-03 | F-03 Medium |
| Capital exit on a live curing line | `PRECONDITION_FAILED` + dead hint | `structures.ts:73-83`, `:218-228` | Yes (refusal) | Hint `decommission_processing_line` is not registered | F-02 High |

**Verdict: Partial (F-02 High, F-03 Medium, F-05 Low).**

## Complete trace

- **Public tool/action + schema.** Rejections are returned by `build_processing_line`, `process_value_added_batch`, `sell_direct`, `sell_product`, `dispose_expired_finished_good` and `sell_structure`; all are single registered entries with schemas admitting `kind`/`lineKind`, `lineId`/`line_id`, `lotId`/`lot_id`, `product`, `quantity`, `channel`, `structureId` via recorded keys + `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:1199-1278`).
- **Registration / availability predicate.** See stages 2, 3, 5, and `structures.ts:187-228` for `sell_structure` (order `46.6`, `machinery`, `M/A/E`). `isAgentAdmitted`/`providerVisibleTools` expose all of them; enabling-tool hints are normalized by `ENABLING_TOOL_NAME_ALIASES` and `enablingToolCoverageReport` (`registry.ts:1008-1016`).
- **Handler.** Each rejection path returns `{state, code, data?}` without calling the mutation engine; enrichments add `enablingTool` where a recovery tool exists (e.g., `EXPIRED_PRODUCT` → `dispose_expired_finished_good` at registry `:146-149`, `WITHDRAWAL_ACTIVE` → `get_food_safety_status` at market-channels `:864-866`, `PRECONDITION_FAILED` for occupancy at structures `:219-228`). `invokeToolInternal` witnesses unchanged state with `stateHashBefore`/`navCentsBefore` (`dispatcher.ts:973-994`), so a refusal is wire-observable as non-destructive.
- **Engine mutation.** Early returns listed in the matrix precede `postLedgerEntry`, `consumeInventoryQuantity`, `sellSpotLot` and all state spreads. The only "duplicate" path is a *successful* second call (F-03): it consumes raw, posts cost and mints another lot — not a mint, but no guard and no caller-visible key.
- **Scheduler/Night caller.** Spoilage/expiry state is produced by `advanceProcessingNight` (`labor-system.ts:533`); refused sales do not run Night.
- **Persisted state / invariants.** Refusals leave `FarmState` and ledger untouched; invariants (`assertStateInvariants` → `assertValueAddedState`, invariants-extra `:958-1009`) therefore never see a partially built batch/lot. `batchSequence` and `MAX_PROCESSING_BATCHES` bound successful paths.
- **Observation / alert.** Specific codes and enabling tools are published in the refusal `data` (see matrix); `valueAddedAlerts` and Night notices disclose the next action (stage 7). `enablingToolCoverageReport` would flag `decommission_processing_line` as unresolved (F-02).
- **Ledger / NAV settlement.** No cash/ledger movement on refusal; refused sale responses include `settlementCents: 0`/`payableCents: 0` (market-channels `:887-892`, `:1229-1237`). Disposal is the one costed exit, once-keyed by lot id (`value-added-processing.ts:1348-1355`).
- **Runtime limit.** Non-destructiveness is derived from static early-return structure; no dispatcher probe or invariant replay was run.
