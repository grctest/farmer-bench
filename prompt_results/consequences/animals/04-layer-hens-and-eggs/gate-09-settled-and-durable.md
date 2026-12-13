# Gate 9 - Settled and durable

**Verdict: Pass with one open shared defect.** Egg dozens, spent-hen head removal, lot provenance, cash, indemnity, evasion fines and NAV post once behind stamps, lot rows and ledger keys; the multi-death disposal charge remains mispriced.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `collect_eggs`, `manage_livestock action=collect/sell`, `sell_product`, `send_to_processing`, `depopulate`, `husbandry_task dispose` |
| Registration/availability predicate | Traceable lot, due schedule row, reportable order for indemnity |
| Handler | `performSpeciesChore`, `collectLivestock`, `sellLivestockProduct`, `depopulateFollowup`, `settleProcessingItems`, `advanceDisposalCompounding` |
| Engine mutation | Product-unit draw, lot creation/consumption, head/value removal, scheduled rows, ledger |
| Scheduler/Night caller | Market Night settlement; finance Night disposal |
| Persisted state | `speciesDetail.lastEggCollect*`, `eggsCollectedDozens`, lot ids `EGG-CHORE-<herd>-<year>-<day>`, ledger once-keys, `disposalCompoundedMovementIds` |
| Observation/alert | Sale receipts, `DISPOSAL_COMPOUND`, depopulation notice |
| Recovery action | Collect cleanly, dispose, re-book pickup |
| Buyer/disposal gate | Gate before quantity/head/cash moves |
| Ledger/NAV settlement | Chore wage `labor`/`cash`; egg sale `cash`/`livestock_sales`; spent-hen sale plus `livestockSaleBookValueEntries`; indemnity posting; fines |
| Exact source symbol | `performSpeciesChore` (`species-husbandry.ts:346-444`), `removeHeadAndValue` (`livestock-value.ts:142`), `advanceDisposalCompounding` (`livestock-husbandry.ts:1674`) |
| Evidence class | source-verified |

## Invariants

- `collect_eggs` draws through the same product-unit bucket the nightly tick filled (`unitsAfter`/`byProductAfter`, `species-husbandry.ts:403-411`); it cannot mint units, and a retry the same day is `PRECONDITION_FAILED` via the persisted collect stamp (`:347-352`).
- The egg lot id is deterministic per flock/year/day and created only if absent (`:415-416`), so a replay does not duplicate the lot.
- `manage_livestock action=collect` draws the same bucket with `decrementProductUnits` and writes one lot (`registry-livestock.ts:1866-1935`).
- Spent-hen head removal and book value use the one-writer `removeHeadAndValue`; revenue and book value post in one balanced entry.
- Depopulation requires an explicit positive count or `all:true` (`livestock-reportable.ts#depopulationPlan`); indemnity is at the published rate.
- Processing receivables settle once and the row is deleted (`market-system.ts#settleProcessingItems`).

## Open defect

- Shared disposal: `staleDisposalClock` prices all outstanding deaths from the newest death (`livestock-husbandry.ts:1575-1580`) while all keys settle (`:1692-1701`).
