# Gate 08 — Valued and refused correctly

Downgraded grade, stressed herd, and damaged structures price through the same sale and insurance gates with no caller relief.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Grade settlement | damaged grade sets lot price | src/farmbench/engine/crop-quality.ts#harvestGradeForCrop |
| Frost loss | root frost exposure priced | src/farmbench/engine/crop-quality.ts#rootFrostExposureLossPct |
| Caller discard | caller grade override ignored | src/farmbench/runner/tool-validation.ts#callerAttestationIgnoredArgs |
| Sale gate | stressed herd blocked or discounted | src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate |
| Insurance path | indemnity keys prevent double pay | src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey |
| Standing terms | reputation settles once | src/farmbench/engine/elevator.ts#applyReputationTermsToSettlement |
| NAV pricing | loss and indemnity net in NAV | src/farmbench/engine/scoring.ts#computeNav |
| Frost parity | field and weather gates agree | src/farmbench/engine/weather.ts#assertFrostHarvestGateParity |
| Drift truth | deposition factor from same weather | src/farmbench/engine/weather.ts#driftDepositionFactor |
| No premium relabel | lot split cannot restore grade | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents |

Verdict: Pass

Evidence class: source-verified
