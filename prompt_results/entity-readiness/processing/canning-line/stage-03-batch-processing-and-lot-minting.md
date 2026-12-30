# Stage 3 — Batch processing and lot minting

## Verdict

Partially functional (source-verified). The canning path consumes a real raw lot, applies 0.9 yield and 14 min/kg labour plus 310¢/kg energy, mints a `processed_canning` lot with `VAL-BATCH-…`/`VAL-LOT-…` ids, and does not read a caller price or grade. However, an advertised `sugar_beet` lot in the catalog's standard tonne unit is refused with `INVALID_QUANTITY` (F-01), and the call has no idempotency key (F-03).

## Evidence scenario

Seed `1`, ruleset `realism_v1`, default opening, 365-day horizon. Not runtime-executed.

## Evidence matrix

| Gate | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `process_value_added_batch` (phase `M/A/E`, domain `field_work`; schema carries `lineId`/`line_id`, `lotId`/`lot_id`, `packaged` plus generated common keys) | `valueAddedToolEntries`, order 145.2; no prerequisite/available predicate | `process_value_added_batch` | `processValueAddedBatch` | Synchronous; capacity counter resets per day key | Batch persisted with `id`, `lineId`, `outputLotId`, `sourceLotId`, `sourceGrade`, `sourceValueCents`, `kind`, dates, shelf life, `spoiled`, `processedKg`, packaging; `assertValueAddedState` bounds batch count (24), sequence and capacity ledger | `get_value_added_status` and `valueAddedObservation` expose batch age, shelf life, output kg/value; `advanceProcessingNight` emits expiry notices | Debits `inventory` for labour+energy+packaging and credits `cash`, once-key `VALUE-ADDED-COST:${batch.id}`; raw-to-made transfer stays inside the inventory asset account | `src/farmbench/tools/registry/value-added-processing.ts:116-190`; `src/farmbench/engine/value-added-processing.ts:945-1245` | source-verified | Pass with F-01/F-03 caveats |
| Reachable | Owned line + raw lot | `processValueAddedBatch` requires an owned line id, an existing positive raw lot, supported product id, no hold/withdrawal/lien/unsound grade, and sufficient cash | Handler then engine | Rejects `UNKNOWN_ID`, `INVALID_QUANTITY`, `UNKNOWN_PRODUCT`, `CAPACITY_EXCEEDED`, `RECORD_CAP_EXCEEDED`, `NO_PROVENANCE`, `INSUFFICIENT_FUNDS`, `EXPIRED_PRODUCT`, `RESIDUE_HOLD_ACTIVE`, `SALE_REQUIRES_LIEN_RELEASE`, `UNSOUND_LOT`, `WITHDRAWAL_BLOCKED` | n/a | Every refusal returns original state | Status reports remaining capacity | No posting on refusal | `value-added-processing.ts:950-1130` | source-verified | Pass |
| Raw input mapping | `rawInputProductId` and `canning.inputAliases` | `canning` maps `produce`, `potato`, `tomato`, `carrot`, `onion`, `cabbage`, `lettuce`, `pumpkin`, `sugar_beet` | `processValueAddedBatch` | `sourceQuantityKg = rawLotQuantityKg(unit, quantity, productId)` | n/a | Supported unit map is only `kg`, `lb`, `cwt` plus flower bunches | n/a | n/a | `value-added-processing.ts:216-286` | source-verified | **Fail for `sugar_beet` in `t`** |
| Yield and capacity | `processedKg = min(sourceKg, remainingKg)`; output `floor(consumedKg * 0.9, 3 decimals)` | `canning` capacity 240 kg/day, yield 0.9 | `processValueAddedBatch` | `consumeInventoryQuantity` consumes the exact units; output lot quantity is `outputKg`; daily used kg is stored by day key | Night does not process; daily key resets naturally when `processedDayKey` changes | `processedTodayKgByLine[lineId]` capped at 240; invariant checks finite and <= capacity | Status and observation report used/remaining kg | Posting is only the transformation cost, not a register margin | `value-added-processing.ts:1035-1100, 1180-1235` | source-verified | Pass |
| Caller cannot set price/grade/quantity | `grade`, `priceCents`, `priceCentsPerKg`, `valueCents`, `quantity` | Handler ignores grade/price; `ignoredArgs` echoes price/grade keys; quantity is not read | `process_value_added_batch` | Engine reads `source.grade` and `source.valueCents` only | n/a | Finished grade is `profile.grade` (`preserved`) unless the source is downgraded or is a flower; batch records `sourceGrade` | Status reports output grade | No caller mark reaches the ledger | `src/farmbench/tools/registry/value-added-processing.ts:145-190`; `value-added-processing.ts:1106-1150` | source-verified | Pass (with F-09 schema note) |
| Idempotency | No request key | No guard | `processValueAddedBatch` | A replay may consume more of the same source lot and mint a new batch | n/a | Batch sequence retained in `batchSequence` | Status shows multiple batches | A replay posts a second transformation cost | `value-added-processing.ts:1135-1145` | source-verified | **F-03 Medium** |

## Trace narrative

1. **Dispatch.** `process_value_added_batch` reads `lineId`/`line_id` and `lotId`/`lot_id`; it validates that the line belongs to the state before any side effect. It then checks for a quality-refused fruit/flower lot and, if so, routes to the existing disposal helper instead of processing it.
2. **Engine intake.** `processValueAddedBatch` resolves the line profile, finds the raw lot, and enforces: positive quantity; no expired graded lot; no hold/quarantine/residue hold; no lien; no unsound grade; positive kg quantity; accepted input alias; no active withdrawal; non-zero remaining daily capacity; batch cap; positive consumable units and output.
3. **Units.** For `potato` (catalog unit `cwt`) and `pumpkin` (unit `lb`), `rawLotQuantityKg` converts correctly. For `sugar_beet` (catalog unit `t`) it returns 0 because `RAW_UNIT_KG` omits tonnes, so the legally harvestable cane-beet input cannot enter this line. This is F-01.
4. **Yield and costing.** The engine consumes `min(sourceKg, remainingKg)` from the source lot, computes `outputKg = floor(consumedKg * 0.9 * 1000) / 1000`, and calculates labour `consumedKg * 14 * 25¢`, energy `consumedKg * 310¢`, plus optional packaging `consumedKg * 3¢`. It requires the source lot to carry positive booked value (`NO_PROVENANCE` otherwise), then capitalises `rawConsumedValue × gradeMultiplier(source.grade)` plus costs into the finished lot's `valueCents`.
5. **Minting.** The output lot id is `VAL-LOT-${lineId}-${year}-${day}-${sequence}` and the batch id is `VAL-BATCH-${sequence}`. The batch persists source lineage, `sourceGrade` and value, timestamps, profile shelf life, packaging and `spoiled: false`. The inventory quantity is kg and is the actual output kg, not the input kg.
6. **Ledger.** Only the transformation cost crosses the ledger: debit `inventory`, credit `cash`, with the once key `VALUE-ADDED-COST:${batch.id}`. The raw-to-finished value transfer is internal to the inventory account, so no register-price margin enters NAV at booking time.
7. **Observation.** `get_value_added_status` derives age, effective shelf life, remaining days, spoilage share and expected revenue from the persisted batch and lot. `get_value_added_status` and `valueAddedObservation` read the same state.

## Failure paths (non-destructive)

| Condition | Code | State effect |
|---|---|---|
| Unknown line or lot | `UNKNOWN_ID` | None |
| Zero/negative raw quantity | `INVALID_QUANTITY` | None |
| Tonne sugar beet (F-01) | `INVALID_QUANTITY` | None |
| Product not accepted by line | `UNKNOWN_PRODUCT` | None |
| Daily capacity exhausted | `CAPACITY_EXCEEDED` | None |
| More than 24 active batches | `RECORD_CAP_EXCEEDED` | None |
| Source value missing | `NO_PROVENANCE` | None |
| Cash below transformation cost | `INSUFFICIENT_FUNDS` | None |
| Held/residue/withdrawal/lien/unsound | corresponding gate code | None |
| Expired graded lot | `EXPIRED_PRODUCT` | None (handler echoes disposal hint) |

## Findings

- F-01 (High): tonne-unit sugar beet is advertised but refused.
- F-03 (Medium): no idempotency key; replay can consume more source.
- F-09 (Low): `quantity` appears in the generated schema but is ignored; required arguments are not enforced at the boundary.
