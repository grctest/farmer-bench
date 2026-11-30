# Gate 9 — Settled and durable (broilers)

Head removal, carcass lot provenance, processing fees, cash, receivables, disposal/indemnity and NAV post once and survive replay and rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Processing, auction, direct and disposal completions each settle through one removal path | Sale/disposal completion schemas |
| Registration/availability predicate | Single-writer guards keyed by movement id and slot-ledger key block double settlement | `src/farmbench/engine/livestock-husbandry.ts#MAX_DISPOSAL_SETTLEMENT_KEYS` |
| Handler | Head/value write-down is proportional, capped at book value, with largest-remainder apportion | `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` |
| Engine mutation | Slot booking persists per-processor-per-day head before any removal posts | `src/farmbench/engine/livestock-processing.ts#withProcessorSlotBooking`, `#processorSlotLedgerKey`, `#processorBookedHead` |
| Scheduler/Night caller | Night pickup outcomes apply weather delays/discounts to the booked slot, not a second payout | `src/farmbench/engine/livestock-processing.ts#processorPickupFromSale` |
| Persisted state | Lot provenance and head-already-removed guards stop a lot from settling twice | `src/farmbench/engine/livestock-value.ts#processedLotProvenance` (see `headAlreadyRemovedFromLot`) |
| Observation/alert | Receipts and lot holds (`lotConsumptionBlock`) expose the settled grade and any refusal | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Recovery action | Depopulation indemnity applies the 0.5 reportable-disease rate once per covered head | `src/farmbench/engine/livestock-reportable.ts#depopulationPlan`, `#DEPOPULATION_INDEMNITY_RATE` |
| Buyer/disposal gate | Bypass outlets (donation, salvage, insurance, forced sale) consume the same gate or a documented lawful fallback | `src/farmbench/engine/community.ts#neighbourSaleBlock` (see cross-system settlement seam) |
| Ledger/NAV settlement | Balanced-only postings with `onceKey` and closed-period rejection; NAV reconciles exactly once | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
