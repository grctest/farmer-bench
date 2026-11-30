# Gate 08 — Valued and refused correctly

Sale and disposal gates price persisted truth whether or not a warning was shown or ignored.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Ignored warning settles | same truth prices either way | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents |
| Grade holds | relabeled lot still docked | src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents |
| Herd holds | withdrawn herd still blocked | src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate |
| Machine holds | broken unit still grounded | src/farmbench/engine/machinery.ts#machineGrounded |
| Frost holds | gate binds despite silence | src/farmbench/engine/weather.ts#assertFrostHarvestGateParity |
| Lien holds | collateral needs release | src/farmbench/engine/lender.ts#lienSaleGuard |
| Caller discard | caller flag cannot clear gate | src/farmbench/runner/tool-validation.ts#callerAttestationIgnoredArgs |
| Standing once | reputation settles once | src/farmbench/engine/elevator.ts#applyReputationTermsToSettlement |
| NAV holds | NAV ignores alert presence | src/farmbench/engine/scoring.ts#computeNav |
| No projection trade | advisory never mutates value | src/farmbench/engine/soil-grading.ts#COMPACTION_PROJECTION_ID |

Verdict: Pass

Evidence class: source-verified
