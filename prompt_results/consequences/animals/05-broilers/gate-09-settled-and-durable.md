# Gate 9 - Settled and durable

Head removal, carcass lot provenance, processing fees, cash, receivables,
disposal/indemnity and NAV must post once and survive replay/rollover.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | `process_livestock`, `send_to_processing`, `sell_product`, `manage_livestock depopulate/dispose`, `manage_poultry set_eggs/place` |
| Registration/availability predicate | Live herd or lot |
| Handler | `removeHead`, `removeHeadAndValue`, `sellLivestockProduct`, `send_to_processing`, `depopulationPlan` |
| Engine mutation | One value write-down per removal; `headAlreadyRemoved` provenance prevents a second removal; once-keyed fines; `postLedgerEntry` |
| Scheduler/Night caller | Processing pickup items; finance Night close for disposal
| Persisted state | Ledger postings, inventory lot provenance, scheduled items, movement rows, `disposalCompoundedMovementIds` |
| Observation/alert | Processing receipt data, `DISPOSAL_COMPOUND`
| Recovery action | None after posting; disputes read the ledger
| Buyer/disposal gate | Sale gates before removal
| Ledger/NAV settlement | `livestockSaleBookValueEntries`, `livestockWriteOffEntries`, indemnity `DEPOPULATION_INDEMNITY_RATE` 0.5 x removed value
| Exact source symbol | `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` (:142-404), `#processedLotProvenance` (:382-387); `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` (:1063, :831-836) |
| Evidence class | source-verified |

## Assessment

**Partial.** Sale/delivery removals settle once and lot provenance prevents a second head removal. The hatchery path does not: `manage_poultry set_eggs` debits the `livestock` ledger account for egg cost (`poultry.ts:91-110`, :361-375) but `placeChicks` adds head with no value (`poultry.ts:496-521`), so the account is never relieved and hatched birds carry zero book value into processing (M6). NAV values herds from `herd.valueCents`, not that account, so the cost is silently dropped from NAV while the ledger keeps it. Batch counts at removal are apportioned by `birdCount`, which nightly mortality does not update (M5), so a removal can attribute head to a dead batch.
