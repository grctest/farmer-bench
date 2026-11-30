# Gate 8 — Valued and refused correctly (sheep)

Lamb, cull ewe, wool and carcass outlets consume the same health, grade, copper-withdrawal, quarantine and safety truth, with no premium relabel or weaker-outlet bypass.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `sell_product`, `process_livestock`, `send_to_processing`, auction — caller `grade` args ignored | Sale tool schemas with ignored caller-grade handling |
| Registration/availability predicate | Both processing outlets registered; slot and acceptance gates bind before payout | `src/farmbench/tools/livestock/registry-livestock-depth.ts`, `src/farmbench/tools/registry/animal-care.ts` |
| Handler | Handlers derive sheep grade from persisted condition/health/quarantine/cull class — never caller labels | `src/farmbench/engine/livestock-processing.ts#sheepCarcassGrade`, `#sheepCarcassGradeForHerd` |
| Engine mutation | Wool clip pays `min(health, fleece)` via the fleece seam; dirty/long-carried clips grade down at shear | `src/farmbench/engine/animal-enterprises.ts#woolGradeForHerd`, `src/farmbench/engine/livestock-husbandry.ts#fleeceConditionGrade` |
| Scheduler/Night caller | Grade inputs are Night-persisted state (health, days since shear, taint, disease); re-shear cannot mint a premium clip | `src/farmbench/engine/animal-enterprises.ts#shearWool` (once per year per herd) |
| Persisted state | Grade truth lives on herd/lot seams (`WOOL-<yearIndex>-<herdId>`, health, copper stamps, quarantine) | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | Receipts publish grade and refusal reasons; unsound lots hit the consumption block | `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Recovery action | No recovery action upgrades a settled grade; re-grading is idempotent from the same state | `src/farmbench/engine/livestock-processing.ts#sheepCarcassGrade` |
| Buyer/disposal gate | Sale gate (copper withdrawal 28 d, quarantine, welfare floor) plus carcass acceptance refuse sick/withdrawn/out-of-condition stock; no outlet bypasses the shared truth | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-processing.ts#cullSettlementCents`, `#auctionSale` |
| Ledger/NAV settlement | Downgraded payouts post once through `gradeMultiplier`; refused loads post nothing | `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier`, `#settledLotPriceCents` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
