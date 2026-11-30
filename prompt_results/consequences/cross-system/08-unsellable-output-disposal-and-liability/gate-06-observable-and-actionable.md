# Gate 06 — Observable and actionable

Gate 6 requires that status, safety, waste, predation and notice tools disclose cause, ids, deadline and disposal action in time.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Safety status | Food-safety status discloses hold, residue and soundness | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Build obs | Build-observation surfaces disposal cause and ids | `src/farmbench/engine/observe.ts#buildObservation` |
| Waste outcome | Waste inspection outcome discloses duty and standing | `src/farmbench/engine/waste-system.ts#wasteInspectionOutcome` |
| Predation alerts | Predation alerts disclose carcass deadlines | `src/farmbench/engine/predation.ts#predationAlerts` |
| Dead-stock severity | Dead-stock severity and deadline order removal | `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours` |
| Enabling3 | Notice enabling-tool linkage resolves disposal actions | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Neighbour block | Neighbour sale block discloses gift eligibility | `src/farmbench/engine/community.ts#neighbourSaleBlock` |
| Donation kinds | Donation counterparty kinds bound lawful gifts | `src/farmbench/engine/community.ts#DONATION_COUNTERPARTY_KINDS` |
| Inspection | Waste inspection and notice flow disclose fines | `src/farmbench/engine/waste-system.ts#noticeToComplyPassed` |
| Claim notice | Claim notice checks disclose the filing window | `src/farmbench/engine/non-crop-insurance.ts#claimNoticeMet` |

Verdict: Pass

Evidence class: source-verified
