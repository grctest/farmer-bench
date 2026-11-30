# Gate 8 — Valued and refused correctly (swine)

Every pork, piglet and cull outlet consumes the same persisted health, welfare, withdrawal, quarantine and safety truth.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `sell_product`, `process_livestock`, `send_to_processing`, auction — caller `grade`/`avgWeightKg` args ignored | Sale tool schemas with ignored caller-grade handling |
| Registration/availability predicate | Both processing outlets registered; slot and acceptance gates bind before payout | `src/farmbench/tools/livestock/registry-livestock-depth.ts`, `src/farmbench/tools/registry/animal-care.ts` |
| Handler | Handlers derive the pork grade from persisted weight/condition/health/quarantine — never caller labels or species aliases | `src/farmbench/engine/livestock-processing.ts#swineCarcassGrade`, `#swineCarcassGradeForHerd` |
| Engine mutation | Pork payout multiplies 74%-dressing weight by `gradeMultiplier(swineGrade)` identically at every outlet | `src/farmbench/tools/registry/markets.ts` pork payout leg, `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` |
| Scheduler/Night caller | Grade inputs are Night-persisted state; re-grading is idempotent from the same state | `src/farmbench/engine/livestock-processing.ts#swineCarcassGrade` |
| Persisted state | Grade truth lives on herd seams (weight, condition, health, quarantine); alias relabel changes nothing | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | Receipts publish the grade and refusal reasons; unsound lots hit the consumption block | `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Recovery action | No recovery action upgrades a settled grade; history is preserved across relabel and retry | `src/farmbench/engine/livestock-processing.ts#swineCarcassGradeForHerd` |
| Buyer/disposal gate | Sale gate plus weight/welfare (`DELIVERY_WELFARE_FLOOR`) /capacity acceptance refuse, condemn or downgrade sick, withdrawn, overdense or out-of-condition pigs; overflow defers via `PROCESSOR_CAPACITY_OVERFLOW` | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-processing.ts#processorCapacityGate`, `#processorDailyCapacity`, `#cullSettlementCents` |
| Ledger/NAV settlement | Graded payouts post once through `gradeMultiplier`; refused/condemned loads post no sale value | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
