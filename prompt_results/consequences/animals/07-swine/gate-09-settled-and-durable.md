# Gate 9 — Settled and durable (swine)

Swine feed/vet/manure, disposal, cull sale, liabilities and NAV post once and survive replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Feed, chore, sale, disposal and compliance completions each settle through one path | Completion schemas across husbandry, sales and finance registries |
| Registration/availability predicate | Single-writer guards (movement-id keys, ledger once-keys) block double settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry` (onceKey, closed-period rejection) |
| Handler | Head/value write-down proportional, capped at book value, with largest-remainder apportion | `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` |
| Engine mutation | Manure moved to zoned fields through the committed spread path, not an advisory copy | `src/farmbench/engine/crop-zone-commit.ts#applyPenManureZoneSpread` |
| Scheduler/Night caller | Night pickup outcomes apply delays/discounts to booked slots, not second payouts | `src/farmbench/engine/livestock-processing.ts#processorPickupFromSale` |
| Persisted state | Lot provenance and head-already-removed guards stop a pork lot settling twice | `src/farmbench/engine/livestock-value.ts#processedLotProvenance`, `#headAlreadyRemovedFromLot` |
| Observation/alert | Receipts and lot holds expose the settled grade and any refusal | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Recovery action | Depopulation indemnity applies the reportable rate once per covered head | `src/farmbench/engine/livestock-reportable.ts#depopulationPlan`, `#DEPOPULATION_INDEMNITY_RATE` |
| Buyer/disposal gate | Bypass outlets (donation, salvage, insurance, forced sale, alias relabel, ownership transfer) consume the same gate or a documented lawful fallback | `src/farmbench/engine/community.ts#neighbourSaleBlock` |
| Ledger/NAV settlement | Balanced-only postings; NAV reconciles exactly once across replay | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
