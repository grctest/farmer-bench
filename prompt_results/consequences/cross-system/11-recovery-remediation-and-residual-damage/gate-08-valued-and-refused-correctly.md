# Gate 08 — Valued and refused correctly

Re-sale and collateral consume post-recovery grade and condition with residual discount; no premium relabel or weaker outlet.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Settled price | post-recovery grade sets price | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents |
| Grade discount | discount from persisted grade | src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents |
| Sale gate | withdrawn herd still blocked | src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate |
| Withdrawal block | lot consumption blocked on hold | src/farmbench/engine/food-safety.ts#lotConsumptionBlock |
| Machine resale | resale from residual condition | src/farmbench/engine/machinery.ts#machineSaleQuoteCents |
| Reputation once | standing terms settle once | src/farmbench/engine/elevator.ts#applyReputationTermsToSettlement |
| Caller discard | caller grade and price ignored | src/farmbench/runner/tool-validation.ts#callerAttestationIgnoredArgs |
| Custom-work gate | settled work blocks reclaim | src/farmbench/engine/finance.ts#isCustomWorkSettled |
| Residue NAV | failed test writes value down | src/farmbench/engine/scoring.ts#environmentalQualityBreakdown |
| Collateral truth | pledge reads same condition | src/farmbench/engine/lender.ts#lienSaleGuard |

Verdict: Pass

Evidence class: source-verified
