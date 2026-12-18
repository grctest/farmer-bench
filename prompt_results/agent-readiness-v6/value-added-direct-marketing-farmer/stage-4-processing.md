# Stage 4 - Processing

## Question
Do `process_value_added_batch` and `process_harvest_lot` consume the source lot, honour yield/capacity/bounded batches, mint positive graded output, record chain evidence, and roll back cleanly on rejection?

## Public surface traced

| Element | Value-added batch | Post-harvest lot |
|---|---|---|
| Registry entry | `value-added-processing.ts#valueAddedToolEntries` order 145.2, `field_work`, `M/A/E` | `crop-animal-expansion.ts#cropAnimalExpansionToolEntries` order 142, `field_work`, `M/A/E` |
| Args | `lineId`/`line_id`, `lotId`/`lot_id`, `packaged` (declared in `input-schema-fallbacks.ts:240`) | `lotId`, `lineId` |
| Handler | invoke 117-175 | invoke 112-131 |
| Engine | `value-added-processing.ts#processValueAddedBatch` 887-1190 | `postharvest.ts#processHarvestLot` 500-732 |
| Inventory draw | `storage-logistics.ts#consumeInventoryQuantity` 873-917 | manual splice at 662-675 |
| Output | lot `VAL-LOT-<line>-<year>-<day>-<seq>`, product `processed_<kind>`, unit `kg`, quantity `floor(consumedKg x yield x 1000)/1000`, value = consumed value + weaned premium + posted costs | lot `<lot>-GRADED`, same product/unit, quantity `kgToLotUnit(keptKg)`, value = keptKg x valuePerKg x (1 + premium), seven-day dated life |
| Ledger | balanced `inventory` debit / `cash` credit for labour+energy+packaging | `labor` + `utilities` debits / `cash` credit; optional `inventory` debit / `other_income` credit for the premium |
| Chain | `recordChainAudit({chainId:'value-added', dutyId:'cleanout', status:'complete', evidenceTool:'process_value_added_batch'})` | none |

## Value-added batch trace
1. Line lookup (`UNKNOWN_ID`), source lookup (`UNKNOWN_ID`).
2. If the source is `*-GRADED`, `gradedLotSettlementBlock` refuses only `EXPIRED_PRODUCT` (900-908).
3. Source quantity must be positive; `rawLotQuantityKg` converts kg, lb and cwt (and flower bunches through `flowerBunchesToPounds/ LB_PER_KG`); an unsupported unit (e.g. `bu`) yields `INVALID_QUANTITY`.
4. Accepted input id is `rawInputProductId(productId) ?? productId`, matched against the line's `inputProductId` and `inputAliases` -> `UNKNOWN_PRODUCT`.
5. Withdrawal probe: `matchingWithdrawalActive(state.livestock, source.productId, clock.ticks, sourceHerdIds)` where `sourceHerdIds` is only the consumed lot's own herd -> `WITHDRAWAL_BLOCKED`. The inherited withdrawal tick is persisted on the batch.
6. Per-line daily capacity from `processedDayKey` / `processedTodayKgByLine` -> `CAPACITY_EXCEEDED`; active-batch cap `MAX_PROCESSING_BATCHES` = 24 -> `RECORD_CAP_EXCEEDED`.
7. Consumed units are capped to capacity; flower bunches stay whole (`Math.floor`); a too-small batch is refused (`CAPACITY_EXCEEDED` with `minimumBatchKg`).
8. Output kg is floored to three decimals and must be positive; labour `consumedKg x labourMinutesPerKg x 25`, energy `consumedKg x energyCentsPerKg`, optional packaging `3c/kg`; `INSUFFICIENT_FUNDS` if cash is short.
9. Source `valueCents` must be positive (`NO_PROVENANCE`); consumed value is prorated, `weanedPremiumCentsFromLot` is added, and the output lot value is the sum plus costs. No register-price margin is minted at booking.
10. Only now is inventory consumed, the batch id allocated by `nextSequenceAfter('VAL-BATCH', allBatches, batchSequence)`, the ledger posted and `recordChainAudit` called. Every rejection above precedes mutation, so a failed call returns the original state.

## Post-harvest trace
- Refuses zero/negative lots (`INVALID_QUANTITY`), already graded/processed lots (`ALREADY_GRADED`), crop-share-reserved lots (`PRECONDITION_FAILED` + `settle_crop_share`), a non-flower lot on the flower bench (`NON_ORNAMENTAL_LOT`), unsupported units (`INVALID_UNIT`).
- Capacity is per line/day; `kgToLotUnit` converts the allowed mass back to the lot unit (bushels floor to whole bushels, flower bunches floor).
- Trim loss reduces kept mass; kept units must be positive and must not exceed the target mass.
- The graded id is collision-checked (`<lot>-GRADED`, then a suffixed variant), so a partial-intake second pass cannot duplicate an inventory id.
- The premium (processed value minus un-premiumed kept value) is booked as inventory/other income; the raw remainder keeps its remaining value.
- Night ages the graded lot once (`gradedSpoiled` guard) and the shared sale gate reads the dated stamps.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | Pass | one entry per tool; args `lineId`, `lotId`, `packaged` reachable | source-verified |
| Reachable | Pass | phase `M/A/E`; line + raw lot are the only prerequisites | source-verified |
| Executed | Pass | handler -> engine -> consume -> ledger -> batch/lot | source-verified |
| Effective | Pass | yield, capacity, cost, provenance and withdrawal all change persisted state | source-verified |
| Observable | Pass | batch/lot/line readbacks and notices | source-verified |
| Recoverable | Pass | every rejection returns the original state with a specific code; next enabling hint on expiry | source-verified |
| Settled and durable | Pass | balanced postings and unique batch/lot ids with a persisted high-water mark | source-verified |
| Repeatable | Pass | second pass on a consumed lot is `UNKNOWN_ID`; capacity resets by day key | source-verified |

## Findings raised here
- VA-01 (High): no lien check on the consumed source lot.
- VA-03 (Medium): the chain-audit row for the production duty is stored as `missing`.
- VA-08 (Low): no crop-share or haul reservation check before consuming a lot.
