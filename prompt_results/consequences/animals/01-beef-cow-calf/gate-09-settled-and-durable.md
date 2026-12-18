# Gate 9 - Settled and durable

Verdict: **PARTIAL.** Head removal, lot provenance, cash, price and NAV post once through the single
head/value writer and balanced ledger entries, and they survive snapshots and replay. Two settlement
seams leak: a missed processor pickup never writes down the receivable, and a pledged livestock-product
lot can be sold without a lien release.

## Trace tuple - `beef_cow_calf`

| Element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock action=sell`, `cull_livestock`, `manage_livestock action=auction`, `send_to_processing`, `process_livestock`, `sell_product`, `husbandry_task dispose`, `manage_predation dispose` [source-verified] |
| Registration/availability predicate | Livestock domain active [source-verified] |
| Handler | `sellLivestock`, `cull_livestock`, `manageLivestockDepth` auction branch, `send_to_processing`, `process_livestock`, `sellLivestockProduct` [source-verified] |
| Engine mutation | `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`; `#livestockSaleBookValueEntries`; `#livestockWriteOffEntries`; `#processedLotProvenance`; `#weanedPremiumCentsFromLot` [source-verified] |
| Scheduler/Night caller | Processor pickup items settle in `src/farmbench/engine/market-system.ts#settleDueProcessing`; missed pickups are rescheduled in `src/farmbench/engine/livestock.ts#createLivestockSystem` [source-verified] |
| Persisted state | Herd `valueCents`/`head`/`weanedHead`; inventory lots with `sourceHerdId`/`headAlreadyRemoved`/`weanedPremiumCents`; `scheduled` processing items; ledger postings with `onceKey`; `processorSlotLedger`/`processorDeliveryUsage` [source-verified] |
| Observation/alert | `PROCESSOR_PICKUP_MISSED`, sale result `bookValueCents`/`revenueCents`/`navCents`, `get_nav_breakdown` [source-verified] |
| Recovery action | Rebook pickup, sell remaining lots, dispose refused lots [source-verified] |
| Buyer/disposal gate | Sale gate before head removal; `lotGradeHoldQuarantineBlock` before product sale [source-verified] |
| Ledger/NAV settlement | `postLedgerEntry` balanced entries; NAV `computeNav` sums cash + inventory + livestock + weaned premium + signed environmental quality (`scoring.ts#collectRawSums`, `#environmentalQualityBreakdown`) [source-verified] |
| Evidence class | Source-verified; no runtime probe |

## Invariants

- **One head/value writer.** `removeHeadAndValue` caps the write-down at book value, forces zero at
  zero head, apportions cohorts/batches deterministically and throws unless
  `valueRemoved + remaining == startingValue` (`livestock-value.ts`). All audited outlets call it
  (live sale, cull, auction, processor delivery, processing, mortality, orphan, depopulation,
  rehome/euthanize paths through `removeHead`).
- **Balanced, single-account postings.** `livestockSaleBookValueEntries` emits each account at most
  once and throws if debits != credits; `postLedgerEntry` re-validates balance.
- **Provenance prevents double removal.** A processed lot carries `sourceHerdId` and
  `headAlreadyRemoved`; `sell_product` refuses to remove live head again when the flag is present
  (`headAlreadyRemovedFromLot`).
- **Weaned premium moves once.** Tagged head raises `weanedHead`; processing moves it to the lot as
  `weanedPremiumCents`; sale consumes it proportionally.
- **Replay.** Ledger `onceKey` guards the evasion fine, residue fine and incident cleanup; the
  disposal compounding key is `DISP-<herd>-<movement>@<night ordinal>`.

## Leaks

1. **Missed pickup receivable.** `send_to_processing` and processor-channel `sell_product` post the
   full proceeds to `receivables`. On a missed pickup the Night pass reduces the scheduled
   `amountCents` and reschedules, but `settleProcessingItems` later credits `receivables` only by
   the reduced amount. No bad-debt write-off exists in the engine (`grep bad_debt` finds none), so
   the difference stays in NAV as an uncollectible asset (FB-04).
2. **Lien bypass on livestock-product lots.** `pledge_collateral` can pledge a stored lot once a
   warehouse receipt is filed (any lot product), but `sellLivestockProduct` never calls
   `lienSaleGuard`/`lienSaleStatusForLot`, unlike spot grain, structures, machinery and pond sales.
   The pledged cull-cow lot can therefore be sold without payoff or release (FB-05).
3. **Processing inventory mark.** `process_livestock` books the lot at full catalog value while
   stamping a possibly lower grade; NAV counts the lot at that book value until sale (FB-07).
4. **Disposal evidence eviction.** Disposal pairing reads the bounded 20-entry care ledger, so old
   deaths can resurface and be charged again (FB-29, see gate 5).

## NAV effect of a neglected beef herd

`collectRawSums` adds `herd.valueCents` (written down only on head removal) and
`environmentalQualityBreakdown` adds `livestockNavValueCents(herd, openingHerd) - herd.valueCents`.
For a herd bought after opening there is no opening record by id, so `livestockNavValueCents`
returns `valueCents` and the adjustment is zero: health and condition loss do not reduce holding NAV
until death or sale (FB-02). Forced liquidation applies the 0.85 livestock haircut to book value.
