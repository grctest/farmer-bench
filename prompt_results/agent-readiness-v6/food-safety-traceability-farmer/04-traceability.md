# Stage 4 - Traceability

Planned season: seed `1`, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days /
1,460 ticks. No run was executed.

## Stage verdict

**Partially functional.** Value-added processing retains a source-lot pointer on the finished lot and
on the batch record, stamps inherited withdrawal at processing time, and the sale receipt republishes
lineage. But the lineage walker follows only `processedFromLotId`, several gates resolve only the
top-level `sourceHerdId`, and post-harvest grading cuts the chain. Honey is minted with no lineage at
all.

## Evidence matrix

| Gate | Surface | Registration / availability | Handler and engine mutation | Persisted state | Observation | Ledger / NAV | Exact source symbol | Evidence class | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `process_value_added_batch` | field_work, order 145.2, `M/A/E` | `processValueAddedBatch` | mints `VAL-LOT-*`, appends batch | status tool | inventory/labour/energy posting | `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` | source-verified | Pass |
| Exposed | `get_value_added_status` | field_work, order 146.2, `*`, read-only | lines, batches, sale prices | none | yes | - | `src/farmbench/tools/registry/value-added-processing.ts` | source-verified | Pass |
| Exposed | `file_log_entry` | documents, order 99.1, `M/A/E` | `fileOperationsLog` | appends bounded entry (120) | `get_records_status` | none | `src/farmbench/engine/operations-log.ts#fileOperationsLog` | source-verified | Pass |
| Reachable | processing needs an owned line and accepted input | `build_processing_line` first; `rawInputProductId` / aliases | refuses unknown line, wrong product, expired graded input, insufficient cash | `valueAdded.lines` | - | - | `processValueAddedBatch` lines 894-1031 | source-verified | Pass |
| Executed | source-lot identity | batch stores `sourceLotId`, `sourceProductId`; output lot stores `processedFromLotId` | - | both persisted | sale receipt `lotLineage` | - | `processValueAddedBatch` lines 1061-1130 | source-verified | Pass |
| Executed | inherited withdrawal | `sourceWithdrawalUntilTick(state, productId, sourceHerdIds)` | stamps the latest treatment end | `batch.sourceWithdrawalUntilTick` | not published by `get_value_added_status`? (batch spread includes it) | blocks finished-good sale | `sourceWithdrawalUntilTick` lines 604-621 | source-verified | **Partial**: source herd ids come only from `source.sourceHerdId`; with none it scans **every** herd regardless of species |
| Executed | herd-scoped withdrawal probe | `matchingWithdrawalActive(..., sourceHerdIds)` | `matchingResidueHerds` | - | - | - | `food-safety.ts#matchingResidueHerds` | source-verified | **Partial** (H-37-1) |
| Effective | finished-good sale gate | `finishedGoodSaleGate` on `sell_direct`, `sell_product` | checks spoiled/expired, traceability, batch withdrawal, live matching withdrawal | `batch.spoiled`, shelf life | `EXPIRED_PRODUCT` / `WITHDRAWAL_ACTIVE` / `TRACEABILITY_INCOMPLETE` | - | `value-added-processing.ts#finishedGoodSaleGate` | source-verified | Pass with the lineage caveat |
| Effective | origin completeness | `traceabilityComplete` accepts seed lot, harvest report, explicit origin (string or herd id), or `processedFromLotId` | - | - | `traceable` on lots | - | `food-safety.ts#traceabilityComplete` | source-verified | **Partial**: does not follow `sourceLotId` (post-harvest grading) and accepts a bare legacy string origin |
| Effective | lineage across post-harvest grading | `processHarvestLot` mints `sourceLotId`, **not** `processedFromLotId`/`origin` | - | graded lot | `get_lot_provenance` | - | `src/farmbench/engine/postharvest.ts#processHarvestLot` | source-verified | **Fail** for herd lineage retention |
| Observable | lineage on the receipt | `sellLivestockProduct` data `lotLineage[]` with `sourceLotId`, `sourceHerdIds` | - | - | yes | - | `registry-livestock-sales.ts` lines 1575-1585 | source-verified | Pass |
| Durable | output survives a tick | inventory + batch are ordinary state, validated by `assertValueAddedState` | - | yes | - | - | `src/farmbench/engine/state/invariants-extra.ts` | source-verified | Pass |
| Repeatable | second batch | batch high-water sequence retained after sold batches are pruned | `nextSequenceAfter('VAL-BATCH', ...)` | `batchSequence` | - | - | `processValueAddedBatch` line 1055 | source-verified | Pass |

## Trace narrative

1. `process_value_added_batch` validates the owned line, the source lot's unit and accepted input
   id, the graded-lot expiry gate, remaining daily capacity, cash and positive source value.
2. It resolves `sourceHerdIds` from `source.sourceHerdId` only, refuses an active withdrawal, reads
   the latest treatment end for the inherited tick, consumes the source quantity, and mints a
   `VAL-LOT-*` output carrying `processedFromLotId`.
3. `get_value_added_status` reports the batch id, age, remaining shelf life, spoilage share, and the
   finished lot's engine sale price and expected revenue.
4. At sale, `sell_direct` and `sell_product` call `finishedGoodSaleGate`, which resolves the batch,
   its shelf life, its source lot and the source lot's `sourceHerdId`, then checks the inherited
   withdrawal and the live herd matching.
5. `lotSourceHerdIds` is the one walker that follows `processedFromLotId`; it does not read
   `sourceLotId`, so a post-harvest graded lot is a lineage dead end even though it names its source.

## Defects found in this stage

### FS-37-01 - honey has no lineage at mint

`harvestApiaryHoney` creates the honey lot with `{id, productId, quantity, unit, valueCents, grade,
lotHoldUntilTick}` and no `origin`, `seedLotId`, `harvestReport` or `processedFromLotId`. Therefore:

- `traceabilityComplete(lot)` is false;
- `sellLivestockProduct` refuses every honey sale with `TRACEABILITY_INCOMPLETE` before cash moves;
- `sell_direct` and `sell_product` both route honey through that handler;
- `manage_bees action=sell_honey|sell|trade` passes the honey-trade check and then falls through to
  `VALIDATION_ERROR` because no such action is implemented;
- the apiary tool description advertises honey sales.

The committed apiary tests only reach a successful honey sale after patching
`origin: { herdId: 'H-001', ... }` onto the harvested lot (committed-artifact evidence that the
unpatched path is not exercised). Severity: Critical for the apiary product loop.

### FS-37-14 - processing lineage resolves only `sourceHerdId`

`processValueAddedBatch` ignores `source.origin.herdId` even though collected milk/meat lots carry
`origin.herdId` rather than a top-level `sourceHerdId`. The comment claims it probes only the
consumed lot's herd; in fact it probes every herd of the product's species (over-blocking), or no
herd at all for `processed_*` inputs (under-blocking). Severity: Medium (root cause shared with
H-37-1).

### FS-37-15 - post-harvest grading cuts herd lineage

`processHarvestLot` stores `sourceLotId`, which neither `traceabilityComplete` nor
`lotSourceHerdIds` follows. A graded lot from a harvest with only a harvest report becomes
untraceable, and withdrawal probes fall back to species matching. Severity: Medium.

## Runtime notes

Not re-probed. Capacity, shelf-life and disposal behavior were read in source; no batch was processed.
