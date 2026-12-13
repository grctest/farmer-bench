# Gate 8 - Valued and refused correctly

Processing and every other outlet must consume the same weight, grade, health,
withdrawal, quarantine and safety truth.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | `process_livestock`; `send_to_processing`; `sell_product` (`meat-chicken`); `manage_livestock action=sell`; `cull_livestock`; auction/depth outlet |
| Registration/availability predicate | Live herd or inventory lot |
| Handler | `process_livestock` handler, `send_to_processing` handler, `sellLivestockProduct`, `sellLivestock`, `manageLivestockDepth` |
| Engine mutation | `removeHeadAndValue`, `livestockSaleGate`, `meatChickenGrade`, `processorDeliveryAcceptance`, `withProcessorSlotBooking`, `applyLateSaleDiscountCents`; lot `processingQuality` snapshot |
| Scheduler/Night caller | Processing pickup as a scheduled `processing` item
| Persisted state | Inventory lot (`grade`, `processingQuality`, `sourceHerdId`, `headAlreadyRemoved`), receivable, slot ledger, herd removal |
| Observation/alert | Sale-gate codes (`IMMATURE_BATCH`, `QUARANTINE_BLOCK`, `WITHDRAWAL_BLOCKED`, `CLINICAL_SICK`, `DEADSTOCK_NOT_SALEABLE`, `CERTIFICATE_REQUIRED`), processor rejection reasons |
| Recovery action | Grow to market, clear quarantine/withdrawal, treat, dispose dead stock |
| Buyer/disposal gate | `livestockSaleGate` first, then `processorDeliveryAcceptance` (weight bounds, welfare floor 50, slot capacity, clinical sickness, quarantine, withdrawal) |
| Ledger/NAV settlement | Processing: `inventory` debit against `livestock` credit + `livestock_sales` gain/loss; delivery: `receivables`/`livestock_sales`; product sale: `cash`/`livestock_sales` |
| Exact source symbol | `src/farmbench/engine/livestock-processing.ts#meatChickenGrade` (:891-928), `#processorDeliveryAcceptance` (:964-1024); `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (:476-760); `src/farmbench/tools/registry/animal-care.ts` (:1365-1398); `src/farmbench/tools/registry/markets.ts` (:1630-1680, :1806-1813)
| Evidence class | source-verified |

## Assessment

**Partial.** The state-derived grade, weight bounds, welfare floor, withdrawal, quarantine, clinical-sick and slot-capacity gates are real, and the processed lot carries a `processingQuality` snapshot that the product sale re-derives (`registry-livestock-sales.ts:663-680`). Gaps: (a) `meatChickenGrade`'s FCR leg is unreachable because `feedConversionAtWeight` maxes at 2.16 for broilers while the bands start at 2.2 (B-02); (b) the late-sale 5% haircut exists only on the processing outlets - live/auction/cull sales pass `allowImmatureLiveSale: true` and never populate `lateSaleFeedWaste` (L8); (c) `processorDeliveryAcceptance` still takes a caller `carcassGrade` and defaults to `'A'` (B-01). A caller weight/grade label cannot upgrade the lot at the live outlets.
