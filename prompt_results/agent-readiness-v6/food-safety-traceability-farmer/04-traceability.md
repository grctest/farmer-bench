# Stage 4 - Traceability

## Scope

Follow harvest/collection lots through `process_value_added_batch`,
`get_value_added_status` and `file_log_entry`; verify source-lot identity, inherited
withdrawal, origin completeness and lineage retention across processing and sale.

## Trace

- **Lot minting.** `processValueAddedBatch`
  (`engine/value-added-processing.ts:618`) consumes a raw lot, books the
  transformation cost to `inventory`/`cash`, and appends a finished lot
  `VAL-LOT-<line>-<year>-<day>-<sequence>` with `processedFromLotId: source.id`
  (`:826-852`). The batch record keeps `sourceLotId`, `sourceProductId`,
  `sourceWithdrawalUntilTick`, `withdrawalCheckedTick`, shelf life and spoilage
  (`:780-800`).
- **Origin completeness.** `traceabilityComplete`
  (`engine/food-safety.ts:382-405`) accepts a stable id/product plus any of
  `seedLotId`, `processedFromLotId`, a seed-lot/harvest-report object, or a
  non-empty origin string field. `lotSourceHerdIds` walks `processedFromLotId`
  chains up to eight hops and collects `sourceHerdId`/`origin.herdId`
  (`food-safety.ts:102-129`).
- **Inherited withdrawal.** At processing, `sourceWithdrawalUntilTick`
  (`value-added-processing.ts:413-430`) takes the max treatment end over matching
  herds; with no source-herd ids it scans every herd. At sale,
  `finishedGoodSaleGate` (`:433-468`) blocks on the stamped batch tick or on live
  `matchingWithdrawalActive` with `sourceHerdIds` derived only from the source
  lot's `sourceHerdId` (`:446-463`).
- **Status and records.** `get_value_added_status` is one crop/animal-expansion
  entry (`registry/crop-animal-expansion.ts:135`); `file_log_entry` is the
  documents entry (`registry/records.ts:24`). Processing itself records a
  chain-audit row (`value-added-processing.ts:828-883`).

## Evidence matrix

| Tool/schema | Registration/availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence class | Gate verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `process_value_added_batch` | crop/animal-expansion entry, `M/A/E` (generated closed schema) | `processValueAddedBatch` | consumes raw lot, mints finished lot, posts cost, chain-audit row | none | `inventory[]` finished lot, `extendedSystems.valueAdded.batches[]`, chain audit | `get_value_added_status` | inventory debit / cash credit; NAV prices lot value | `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` | source-verified | Exposed pass; Reachable pass; Executed pass; Effective partial |
| `get_value_added_status` | one entry, readOnly | status projection | none | none | reads lines/batches | shelf life, spoiled, capacities | none | `src/farmbench/tools/registry/crop-animal-expansion.ts` | source-verified | Exposed pass |
| `file_log_entry` | one documents entry, `M/A/E` | `fileOperationsLog` | appends bounded log row | none | `extendedSystems.operationsLog[]` | `get_records_status` | none | `src/farmbench/engine/operations-log.ts#fileOperationsLog` | source-verified | Exposed pass |
| finished-good sale gate | markets/market-channels/specialty entries | `finishedGoodSaleGate` | rejects sale | none | reads batch + source lot | block code | none | `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` | source-verified | Effective partial |

## Gate assessment

- **Exposed/Reachable/Executed:** pass - the processing tool, status read and log
  tool each have one live entry and real state mutations.
- **Effective:** partial. Source-lot identity and lineage survive processing
  (`processedFromLotId` + batch `sourceLotId`). But the sale-side live withdrawal
  probe reads only `sourceHerdId` from the source lot
  (`value-added-processing.ts:449-455`), while `lotSourceHerdIds` also understands
  `origin.herdId`. For a treatment started after processing on a herd identified
  only through `origin.herdId`, `matchingWithdrawalActive` sees an empty source list
  for a `processed_*` product and returns false (`food-safety.ts:87-90`), so the
  finished good can be sold inside the withdrawal. The stamped
  `sourceWithdrawalUntilTick` only covers treatments known at processing time. See
  FS37-M4.
- **Observable and recoverable:** pass - status exposes batches, shelf life and
  spoilage; block codes are specific.
- **Settled and durable:** pass - finished-lot value is the consumed source value
  plus posted costs; no register-price margin is booked
  (`value-added-processing.ts:756-767`, `:801-824`).
- **Repeatable and economical:** not established.
