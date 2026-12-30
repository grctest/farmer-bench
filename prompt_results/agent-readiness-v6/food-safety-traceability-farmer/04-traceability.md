# Stage 4 — Traceability

## Scope

Follow harvest/collection lots through `process_value_added_batch`, `get_value_added_status`, and `file_log_entry`; verify source-lot identity, inherited withdrawal, origin completeness, and lineage retention across processing and sale.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `process_value_added_batch`, `get_value_added_status` in `valueAddedToolEntries`; `file_log_entry` in `recordsToolEntries`. |
| Reachable | Pass (source-verified) | Value-added tools require an owned line/batch and raw lot; `process_value_added_batch` is phase M/A/E. |
| Executed | Pass (source-verified) | `processValueAddedBatch` consumes source quantity, mints a `VAL-LOT-*` output with `processedFromLotId`, charges labour/energy/packaging, records chain audit. |
| Effective | Partial (source-verified) | Source-lot id, idempotency and persisted source value are real; inherited withdrawal is resolved from `sourceHerdId` only, so a lot whose lineage is on `origin.herdId` (collected milk/eggs) yields empty `sourceHerdIds` and the finished-good gate misses a later treatment (H-37-1). |
| Observable | Pass (source-verified) | `get_value_added_status` lists lines/batches/lots; `buildObservation` publishes `lineage` rows with `sourceHerdIds` and `residueTest`. |
| Settled/durable | Pass (source-verified) | Transformation cost posted to `inventory`/`cash` once-keyed; batch/line/sequence persisted; output lot value = consumed value + costs. |
| Repeatable | Pass (source-verified) | Sequence-based ids; batch cap and daily capacity enforced; spoiled lots refused at intake/sale. |

## Complete trace

1. **Public tool/schema — `process_value_added_batch`** (`src/farmbench/tools/registry/value-added-processing.ts`): phase M/A/E, `domain: 'field_work'`. Args: `lineId`/`line_id`, `lotId`/`lot_id`, `packaged`. Validates the owned line before any refused-lot disposal.
2. **Availability:** admitted when the tool's phase matches; no extra domain prerequisite in the handler beyond the owned line.
3. **Handler** → `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`:
   - refuses unknown line/lot, expired graded lot (`EXPIRED_PRODUCT`), held/quarantined/unsound lot (`lotGradeHoldQuarantineBlock`), persisted residue failure (`RESIDUE_HOLD_ACTIVE`), lien (`SALE_REQUIRES_LIEN_RELEASE`), unsound grade, wrong input product, active withdrawal (`WITHDRAWAL_BLOCKED`), capacity (`CAPACITY_EXCEEDED`), batch cap, cash (`INSUFFICIENT_FUNDS`), missing provenance (`NO_PROVENANCE`).
   - source-lot identity: `sourceLotId: source.id` on the batch, `processedFromLotId: source.id` on the output lot; `grade` propagated; `residueTestResult` copied when present; flower `storageQuality` copied.
4. **Engine mutation:** consumes source quantity via `consumeInventoryQuantity`; mints `VAL-LOT-${lineId}-${year}-${day}-${sequence}` with `productId: 'processed_${line.kind}'`, `unit: 'kg'`, `valueCents` from source value + labour/energy/packaging; appends `ProcessingBatchState`; updates `processedTodayKgByLine`; calls `recordChainAudit` for the production duty; posts the cost ledger entry.
5. **Scheduler/Night caller:** `advanceProcessingNight` (called from the Night pipeline) marks expired batches spoiled, writes down inventory and raises expiry notices.
6. **Persisted state and invariants:** `extendedSystems.valueAdded { lines, batches, batchSequence, processedDayKey, processedTodayKgByLine }`; output lot fields `processedFromLotId`, `productId`, `valueCents`, `grade`; invariants validate value-added state through the hub.
7. **Observation/alert:** `get_value_added_status` (`src/farmbench/tools/registry/value-added-processing.ts`) lists lines, batches and finished lots; `src/farmbench/engine/observe.ts#observationLineage` computes `sourceHerdIds` via `lotSourceHerdIds(lot, state.inventory)` (walks `sourceHerdId`, `origin.herdId` and up to 8 `processedFromLotId` hops) and merges persisted `residueTest`.
8. **Ledger/NAV:** transformation cost debits `inventory`, credits `cash` under `VALUE-ADDED-COST:${batch.id}`; output lot value capitalised into inventory (holding NAV); `advanceProcessingNight` writes down expired lots cash-neutrally (inventory debit/credit with losses).
9. **Withdrawal inheritance:** at processing time `sourceWithdrawalUntilTick(state, source.productId, sourceHerdIds)` stamps the batch's `sourceWithdrawalUntilTick`; `finishedGoodSaleGate` checks that stamp plus `matchingWithdrawalActive(state.livestock, lot.productId, clock.ticks, sourceHerdIds)`.
10. **Evidence class:** source-verified.

## Origin completeness

- `traceabilityComplete(lot)` requires a stable `id`/`productId` and at least one of `seedLotId`, `processedFromLotId`, `seedLot`, `harvestReport`, or `origin` (string or object with `herdId`).
- Collected milk/egg/wool lots in `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` stamp `origin: { herdId, day, yearIndex }` and do **not** stamp `sourceHerdId`. Processed meat lots (`animal-care.ts` processing) stamp `sourceHerdId` and `origin`.
- Because `processValueAddedBatch` and `finishedGoodSaleGate` read only `source.sourceHerdId` / `sourceLot.sourceHerdId`, collected milk/egg lots resolve to `sourceHerdIds = []`. `matchingResidueHerds` treats `processed_*` with empty `sourceHerdIds` as "no relevant herds", so a treatment started on the source herd after processing does not block the finished good (**H-37-1**). The batch's snapshot `sourceWithdrawalUntilTick` was computed from the `anySpecies` fallback (all herds) at processing time, so it errs one way at intake and silently misses later treatments at sale.

## `file_log_entry`

- Exposed via `recordsToolEntries` (`src/farmbench/tools/registry/records.ts`), phase M/A/E, schema with `actionId`, `actor`, `note`, `targetId`/`target_id`, `workOrderId`/`work_order_id`.
- `src/farmbench/engine/operations-log.ts#fileOperationsLog` rejects a recordable action with no `workOrderId` (`NO_WORK_EVIDENCE`), validates a bound work order is complete, and appends a bounded entry (retention cap 120).
- Verified evidence class: source-verified.

## Stage verdict

**Partially functional.** Lot minting, source-lot identity, lineage observation, cost settlement and expiry are in place; inherited-withdrawal lineage fails for collected raw lots feeding value-added batches (H-37-1).

