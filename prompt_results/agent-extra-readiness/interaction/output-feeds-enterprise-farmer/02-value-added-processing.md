# Stage 2 — Value-added processing: does one input lot become one settled output, consumed exactly once?

**Contract (docs).** `lat.md/crop-operations.md#Value-added processing`:
`processValueAddedBatch` "consumes only the unit-aware quantity that fits
remaining daily capacity", mints one `processed_*` finished lot, prices from the
engine register, and "probes only the consumed lot's source herd for
withdrawals"; `consumeInventoryQuantity` is the single consumption authority;
expired outputs are written down and disposed once.

**Live caller chain.** `process_value_added_batch` tool
(`src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries`,
invoke at 117-138) → `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`
(887-1190) → `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`
(1050) and `src/farmbench/engine/ledger.ts#postLedgerEntry` (1086-1105) →
`recordChainAudit`. The tool is registered, phase `M/A/E`, and echoes
`grade`/price keys as `ignoredArgs` (159-164).

**What works (source-verified).**

- Line build is once-per-kind ahead of the ledger posting:
  `buildProcessingLine` (739-813) returns `ALREADY_INSTALLED` before charging
  capital, and appends a NAV-bearing `StructureState` under the same id.
- Intake is unit-aware and bounded: `rawLotQuantityKg` (263-285), capacity check
  (955-970), `consumedUnits` and yield cap (975-1018), labour/energy/packaging
  charged from one rate (1019-1028).
- Consumption and minting are paired: `consumeInventoryQuantity` removes or
  reduces the source at 1050; exactly one `VAL-LOT-*` output and one
  `VAL-BATCH-*` batch are minted with a monotonic `batchSequence` (1055-1081,
  1112-1131). Value comes from the consumed lot's booked value plus weaned
  premium plus posted cost (1032-1048) — no register-price margin is minted.
- idempotent settlement: shelf-life write-down and disposal use once keys and
  balanced postings (`advanceProcessingNight` 1196-1305,
  `disposeExpiredFinishedGood` 1307-1382).

**What is broken / missing for an agent.**

- **M1 (provenance dropped).** The recommended raw lot comes from
  `manage_livestock action:collect, unit:'kg'`
  (`src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`,
  1985-2031), which stamps `origin.herdId`, not `sourceHerdId`.
  `processValueAddedBatch` reads only `source.sourceHerdId` (931-937) → empty
  ids → `sourceWithdrawalUntilTick` (604-621) scans **every herd** and
  `matchingResidueHerds` (`src/farmbench/engine/food-safety.ts:74-88`) falls back
  to all herds of the product's species. A clean herd's batch can inherit a
  foreign withdrawal stamp and be refused at sale by `finishedGoodSaleGate`
  (625-666).
- **M1 (live probe goes inert).** At sale, `finishedGoodSaleGate` re-derives
  source ids from `state.inventory.find(batch.sourceLotId)` (644-653). Full
  consumption removed that lot, so ids are empty and
  `matchingResidueHerds` returns `[]` for a `processed_*` product
  (food-safety.ts:79-82). A withdrawal that starts on the true source herd
  after processing is not caught. The docs' "probes only the consumed lot's
  source herd" is not achieved on either side.

**Fix.** Use `lotSourceHerdIds(source, state.inventory)` in `processValueAddedBatch`
for the withdrawal probe and `sourceWithdrawalUntilTick`; persist `sourceHerdIds`
on `ProcessingBatchState` and use it in `finishedGoodSaleGate` instead of
re-resolving a consumed lot. Full details in finding M1 of
[findings-and-fixes.md](findings-and-fixes.md).

**Findings referenced:** M1 (Medium). Mint/consume accounting itself passes.
