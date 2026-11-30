# Gate 02 — Immediate and stateful

Gate 2 requires that the first effect changes persisted grade, hold, withdrawal, waste, policy or inventory state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Unsound stamp | Unsound grade set stamps condemned lots | `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES` |
| Hold stamp | Hold flag stamps the lot | `src/farmbench/engine/food-safety.ts#lotHoldActive` |
| Traceability | Traceability completeness stamps the lot | `src/farmbench/engine/food-safety.ts#traceabilityComplete` |
| Withdrawal | Withdrawal activity stamps treated animals and honey | `src/farmbench/engine/food-safety.ts#herdWithdrawalActive` |
| Apiary hold | Honey hold-until tick stamps the honey lot | `src/farmbench/engine/food-safety.ts#honeyLotHoldUntilTick` |
| Carcass | Disposal method and uncollected count stamp dead stock | `src/farmbench/engine/predation.ts#uncollectedCarcassCount` |
| Duty | Waste duty kinds stamp the obligation | `src/farmbench/engine/waste-system.ts#WASTE_DUTY_KINDS` |
| Spill | Spill reportability stamps the event | `src/farmbench/engine/waste-system.ts#spillReportable` |
| Policy | Claim notice and coinsurance stamp the policy | `src/farmbench/engine/non-crop-insurance.ts#claimNoticeMet` |
| Donation id | Transfer id stamps the gift | `src/farmbench/engine/community.ts#deriveDonationTransferId` |

Verdict: Pass

Evidence class: source-verified
