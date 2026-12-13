# Gate 4 - Propagating

One sick bird must reach pen-mates and the batch through real coupling; a rejected
load must reach other lots, crew and processor capacity.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | `manage_livestock report_disease`; `manage_livestock movement`; `send_to_processing`; Night tick |
| Registration/availability predicate | Broiler herd; detail seam optional |
| Handler | `advanceHerdDisease`, `withinHerdMortalityFor`, `neighbourIntroductionMultiplier`, `processorDeliverySlots`, `withProcessorSlotBooking` |
| Engine mutation | Within-herd prevalence seeded `100/max(1, head)` and grown by `withinHerdIncidencePct` with contact cap 2; quarantine halves spread; vaccination coverage cuts risk; processor slot ledger books head |
| Scheduler/Night caller | `advanceHerdForTick`; `send_to_processing` handler |
| Persisted state | `disease.withinHerdPrevalencePct`, `processorSlotLedger`, `processorDeliveryUsage`, `movements` |
| Observation/alert | `HERD_PREVALENCE`, `HERD_INFECTION`, processor capacity/refusal codes |
| Recovery action | treat with withdrawal, vaccinate through health programme, quarantine/standstill, clear disease via vet |
| Buyer/disposal gate | `livestockSaleGate` (`QUARANTINE_BLOCK`), `processorDeliveryAcceptance` (capacity booked), `deliveryAcceptance` reason |
| Ledger/NAV settlement | Slot booking is state only; payout books `receivables`/`livestock_sales` |
| Exact source symbol | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`; `src/farmbench/engine/livestock-processing.ts#withProcessorSlotBooking` |
| Evidence class | source-verified |

## Assessment

**Partial.** Disease spread and processor capacity propagation are real. Batch-level
propagation is incomplete: nightly mortality reduces herd head but leaves
`PoultryBatchState.birdCount` untouched (M5), so the batch record does not reflect
the sick birds that died. The aggregate within-herd path is replaced (not layered)
by pen SEIR whenever a detail seam exists (`livestock-tick.ts:1153-1176`).
