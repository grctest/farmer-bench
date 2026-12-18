# Stage 3 — Batch processing and lot minting (`process_value_added_batch`)

Evidence frame: seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed). All current claims **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Gate | Result | Source symbol / line | Evidence class |
|---|---|---|---|
| Exposed | Pass — exactly one entry, `field_work`, phase `M/A/E` | `tools/registry/value-added-processing.ts:108-176` | source-verified |
| Reachable | Pass — requires an owned line, a real accepted raw lot and cash for labour/energy | engine `:895-949`, `:1029-1038` | source-verified |
| Executed | Pass — handler validates/normalizes, ignores grade/price keys, routes to real handler and posts ledger | registry `:117-174`; engine `:887-1190` | source-verified |
| Effective | Pass — consumes raw, applies 0.72 yield, mints `processed_curing` kg lot with engine ids/value | engine `:971-1018`, `:1047-1062`, `:1112-1130` | source-verified |
| Caller-proof quantity/price | Pass — no quantity/price argument; ignored keys echoed | registry `:159-164`; `tool-validation.ts#ECHOED_SOURCE_ARG_KEYS` `:112-116` | source-verified |
| Freshness intake | Pass — expired graded lots refused before mutation | engine `:903-908` | source-verified |
| Withdrawal lineage | Pass — probes only the consumed lot's source herd | engine `:931-954` | source-verified |
| Repeatable | **Partial** — no domain idempotency key (F-03); remainder reprocessing is intended | engine `:887-1190`; dispatcher `idempotencyKey` `:922-940` | source-verified |
| Grade provenance | **Partial** — finished grade is the static `profile.grade` for meat (F-01) | engine `:1120-1128` | source-verified |
| Settled/durable | Pass — balanced inventory/cash posting and monotonic batch sequence | engine `:1055-1059`, `:1086-1105`, `:1137-1154` | source-verified |

**Verdict: Partial (F-01 High, F-03 Medium).**

## Complete trace

- **Public tool/action + exact schema.** `process_value_added_batch` / same `action`, domain `field_work`, phase `M/A/E` (registry `:109-116`). Handler reads `lineId`/`line_id`, `lotId`/`lot_id` (`:119-120`) and `packaged` (`:131`). Grade and price keys (`grade`, `priceCents`, `priceCentsPerKg`, `valueCents`) are not read and are echoed in `ignoredArgs` (`:159-164`); `validateToolArgs` classifies caller price keys as echoed/non-authoritative (`tool-validation.ts:112-116`, `:134-160`). Generated schema: `TOOL_ARG_KEYS_BY_NAME.process_value_added_batch = ['packaged']` (input-schema-fallbacks `:240`) plus `COMMON_TOOL_ARG_KEYS` supplying `lineId`, `lotId`, `lot_id`, `action` (`:1199-1278`).
- **Registration / availability predicate.** One entry at order `145.2` in `valueAddedToolEntries`; admitted via `isAgentAdmitted`/`providerVisibleTools`; phase-gated M/A/E; no `available(state)` predicate, but the handler's engine preconditions effectively require an owned line and a raw lot.
- **Handler.** `invoke` (registry `:117-174`) first calls `disposeRefusedLotForProcessing` (fruit/flower refused-grade exit — not applicable to a meat lot), then calls `processValueAddedBatch(state, lineId, lotId, state.clock, packaged)`. Failure returns `{state, code, data:{lineId,lotId}}`, adding `enablingTool: 'dispose_expired_finished_good'` for `EXPIRED_PRODUCT` (`:139-151`). Success adds `redirect: ['sell_direct']` only for missing/canning/freezing lines (`:155-158`; doc scopes the hint to produce lines — `lat.md/crop-operations.md:121`).
- **Engine mutation.** `processValueAddedBatch` (`:887-1190`):
  - Intake: line and lot must exist (`UNKNOWN_ID`, `:895-899`); expired graded lots refused (`:903-908`); `quantity > 0` and convertible kg (`:909-920`); product accepted through `rawInputProductId`/`MEAT_INPUT_IDS` and `profile.inputAliases` (`:921-930`); only the source lot's own herd is withdrawal-probed (`:931-949`); inherited withdrawal tick captured (`:950-954`).
  - Capacity: daily per-line kg counter keyed `${yearIndex}-${day}`; `CAPACITY_EXCEEDED` at zero remaining (`:955-970`); active-batch cap 24 (`MAX_PROCESSING_BATCHES`, `:291`, `:972-974`); consumed units computed unit-aware, fractional for kg (`:975-1010`).
  - Yield and value: `outputKg = floor(consumedKg × 0.72 × 1000)/1000` (`:1011-1018`); labour `round(consumedKg × 22 × 25)` (`:1019-1023`, no `/60`); energy `round(consumedKg × 540)` (`:1024`); optional packaging (`:1025-1027`); `INSUFFICIENT_FUNDS` (`:1029-1031`); `NO_PROVENANCE` when source book value ≤ 0 (`:1036-1038`); `outputValueCents = consumedValueCents + weanedPremium + totalCost` (`:1039-1048`). The register price never enters booking (comment `:1032-1035`).
  - Minting: `consumeInventoryQuantity` draws the real raw units (`:1050-1054`); `nextSequenceAfter('VAL-BATCH', …)` (`:1055-1059`); `outputLotId = VAL-LOT-${lineId}-${year}-${day}-${sequence}` (`:1060`); `batch.id = VAL-BATCH-${sequence}` (`:1062`); batch records lineage (`sourceLotId`, `sourceProductId`, `sourceWithdrawalUntilTick`, `withdrawalCheckedTick`), `kind: 'curing'`, production stamps, `shelfLifeDays = 90 (+7 if packaged)`, `spoiled: false`, `processedKg` (`:1061-1081`).
  - Finished lot: `productId: 'processed_curing'`, `quantity: outputKg`, `unit: 'kg'`, `valueCents: outputValueCents`, `grade: profile.grade ('cured')` for non-flower sources (`:1112-1125`), `processedFromLotId: source.id` (`:1129`). Only flower sources copy `source.grade`/`storageQuality` (`:1121-1128`) — F-01.
  - Ledger/state: debit `inventory` / credit `cash` for transformation cost (`:1086-1105`); `recordChainAudit` marks the production duty complete (`:1109-1164`); valueAdded counters updated with `batchSequence`, `processedDayKey`, `processedTodayKgByLine` (`:1137-1154`). Returns consumed/output kg, cost, source/remaining quantities and remaining capacity (`:1165-1188`).
- **Scheduler/Night caller.** None at call time. The minted batch is later aged by `advanceProcessingNight` (stage 4).
- **Persisted state / invariants.** `state.inventory` (finished lot), `valueAdded.batches`, `batchSequence`, per-day capacity counters. `assertValueAddedState` caps batches at 24, requires unique batch ids `VAL-BATCH-\d+`, valid produced day 1-365, `shelfLifeDays >= 1`, boolean `spoiled`, and `batchSequence >= highest live sequence` (invariants-extra `:981-1008`).
- **Observation / alert.** Status batch readout adds `batchId`, `ageDays`, `shelfLifeRemainingDays`, `spoilageSharePct`, `packagingCostCents` (registry `:190-209`); finished-lot readout adds `salePriceCentsPerKg = 3,000`, `expectedRevenueCents`, `batchId`, shelf life, spoilage share and disposal enablingTool when spoiled (`:242-300`).
- **Ledger / NAV settlement.** Only transformation cost crosses the ledger boundary (`:1082-1105`); the finished lot's book value is carried in the `inventory` NAV bucket (scoring `:771-775`). No sale margin is minted at booking.
- **Idempotency limit (F-03).** The dispatcher dedupes only identical `(name, args, phase, day, year)` under one `callId` (`dispatcher.ts:922-940`); a new round or callId re-executes, consuming more raw and minting a second lot. No domain `batchKey` exists in the handler or schema.
