# Gate 08 — Valued and refused correctly

Re-sale and collateral consume post-recovery grade/condition and residual damage; no premium relabel and no weaker outlet bypass the shared truth.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Sale, pledge, and outlet tools settle from persisted grade/condition | `src/farmbench/tools/registry/markets.ts`, `src/farmbench/tools/registry/market-channels.ts`, `src/farmbench/tools/registry/logistics.ts` |
| Registration/availability predicate | Withdrawal, residue, and apiary flags block restricted sales | `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` |
| Handler | Sale handlers derive grade server-side; caller labels cannot inject value | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Engine mutation | Canonical discounts map persisted grade to price deterministically | `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS`, `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents` |
| Scheduler/Night caller | No scheduler path upgrades grade or lifts a block early | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-sale-gate.ts#livestockLotWithdrawalBlock` |
| Persisted state | Post-recovery grade, wear, and withdrawal stamps persist to the sale tick | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/food-safety.ts#herdWithdrawalActive` |
| Observation/alert | Buyers see the same discounted truth the agent was warned about | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Repair-then-resell shows residual loss via net NAV and sale quote | `src/farmbench/engine/machinery.ts#repairNetNavCents`, `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Buyer/disposal gate | Refusal, downgrade, and distressed pricing apply at every outlet equally | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Discounted proceeds post once; liquidation NAV bounds the floor | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

Verdict: **Fully functional**

Evidence class: source-verified
