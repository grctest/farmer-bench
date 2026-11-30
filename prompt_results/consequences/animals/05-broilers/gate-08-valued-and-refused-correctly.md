# Gate 8 — Valued and refused correctly (broilers)

Processing and every other outlet consume the same persisted weight, grade, health, withdrawal, quarantine and safety truth.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `send_to_processing`, `process_livestock`, `sell_product`, auction, direct — caller `grade`/`avgWeightKg` args ignored | `ignoredArgs` filter lists grade/weight keys in `src/farmbench/tools/registry/markets.ts` |
| Registration/availability predicate | Both processing outlets registered; slot booking required before acceptance | `src/farmbench/tools/livestock/registry-livestock-depth.ts`, `src/farmbench/tools/registry/animal-care.ts` |
| Handler | Handlers derive broiler grade from persisted weight/health/welfare/disease/quarantine/FCR — never from caller labels | `src/farmbench/engine/livestock-processing.ts#meatChickenGrade`, `src/farmbench/engine/livestock-growth.ts#feedConversionAtWeight` |
| Engine mutation | Payout multiplies 72% dressing by `gradeMultiplier(broilerGrade)` identically at every outlet | `src/farmbench/tools/registry/markets.ts` broiler payout leg, `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` |
| Scheduler/Night caller | Late loads take the bounded 5% haircut via the same helper at all three outlets | `src/farmbench/engine/livestock-processing.ts#applyLateSaleDiscountCents`, `#PROCESSOR_LATE_SALE_DISCOUNT_SHARE` |
| Persisted state | Grade inputs (weight, health, welfare, disease, FCR) are persisted seams, not call arguments | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | Receipt publishes the grade, discount cents and refusal reasons; unsound lots hit the consumption block | `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#UNSOUND_LOT_GRADES` |
| Recovery action | No recovery action can upgrade a settled grade; re-grading is idempotent from the same state | `src/farmbench/engine/livestock-processing.ts#meatChickenGrade` |
| Buyer/disposal gate | Sale gate (maturity 49 d, late window 14 d, withdrawal, quarantine) plus weight/welfare/capacity acceptance refuse bad loads; double-booked slots refused via the ledger key | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#BROILER_MIN_MARKET_DAYS`, `#BROILER_LATE_SALE_AFTER_DAYS`, `src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey`, `#withProcessorSlotBooking`, `#processorCapacityGate` |
| Ledger/NAV settlement | Net payout (after discount) posts once; refused loads post nothing | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
