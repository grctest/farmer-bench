# Gate 9 — Settled and durable (sheep)

Feed/mineral/vet, wool and cull sales, disposal, liabilities and NAV post once and survive snapshots, replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Mineral, chore, shear, sale and disposal completions each settle through one path | Completion schemas across husbandry, enterprise and sales registries |
| Registration/availability predicate | Single-writer and once-per-year guards block double settlement (shear stamp, disposal keys, ledger once-keys) | `src/farmbench/engine/animal-enterprises.ts#shearWool` |
| Handler | Head/value write-down proportional, capped at book value, with largest-remainder apportion | `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` |
| Engine mutation | Wool lot minted once per year; grade fixed at shear from persisted truth | `src/farmbench/engine/animal-enterprises.ts#shearWool`, `#woolGradeForHerd` |
| Scheduler/Night caller | Night pickup outcomes apply delays/discounts to booked slots, not second payouts | `src/farmbench/engine/livestock-processing.ts#processorPickupFromSale` |
| Persisted state | Lot provenance and head-already-removed guards stop a carcass or wool lot settling twice | `src/farmbench/engine/livestock-value.ts#processedLotProvenance` |
| Observation/alert | Receipts and lot holds expose the settled grade and any refusal | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Recovery action | Depopulation indemnity applies the 0.5 reportable rate once per covered head | `src/farmbench/engine/livestock-reportable.ts#depopulationPlan`, `#DEPOPULATION_INDEMNITY_RATE` |
| Buyer/disposal gate | Bypass outlets (donation, salvage, insurance, forced sale, ownership transfer) consume the same gate or a documented lawful fallback | `src/farmbench/engine/community.ts#neighbourSaleBlock` |
| Ledger/NAV settlement | Balanced-only postings with closed-period rejection; NAV reconciles exactly once across replay | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
