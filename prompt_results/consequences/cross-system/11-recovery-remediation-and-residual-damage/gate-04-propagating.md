# Gate 04 — Propagating

Recovery and residual damage reach sibling lots, cohorts, machines, fields, buyers, insurance, and NAV through real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Sibling lots | grade truth shared across outlets | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents |
| Herd cohorts | withdrawal holds whole cohort | src/farmbench/engine/food-safety.ts#herdWithdrawalActive |
| Other machines | one cleaned sprayer leaves sibling debit | src/farmbench/engine/sprayer-hygiene.ts#contaminationFactor |
| Fields | field debit persists independent of machine | src/farmbench/engine/sprayer-hygiene.ts#recordContamination |
| Buyers | all outlets read settled price | src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents |
| Insurance | prevented-planting keyed per dedupe | src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey |
| Standing | reputation settles once per sale | src/farmbench/engine/elevator.ts#applyReputationTermsToSettlement |
| NAV | residual write-down nets in NAV | src/farmbench/engine/scoring.ts#environmentalQualityBreakdown |
| Forced sale | liquidation path reads same residue | src/farmbench/engine/scoring.ts#forcedLiquidationNav |
| Alerts | residual alerts name affected ids | src/farmbench/engine/observe-alerts.ts#domainObservationAlerts |

Verdict: Pass

Evidence class: source-verified
