# Verification - recovery, remediation and residual damage

## Source-derived checks performed
- Read `src/farmbench/engine/livestock-health.ts` treatment/withdrawal/sale (130-259).
- Read `src/farmbench/engine/drying.ts` safe moisture, wet-clock clearing, drying estimate, grade gate (395-535, 1320-1459).
- Read `src/farmbench/engine/food-safety.ts` residue/apiary/consumption (820-1014).
- Read `src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue` (301-359).
- Read `src/farmbench/engine/machinery.ts` repair/valuation (440-549).
- Read `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` and residue NAV constants (557-679).
- Confirmed symbols: `recordTreatment`, `checkLivestockSaleAllowed`, `cleanSprayer`, `disposeRinsate`, `recordContamination`, `contaminationFactor`; `removeHeadAndValue`, `removeBlock`; `preventedPlantingPaidKey`; `customWorkCompletionKey`, `isCustomWorkSettled`; `applyReputationTermsToSettlement`.

## Replay / year-boundary assertions
- Residual grade/hold/withdrawal/liability markers persist and are re-validated on read; no day-365 clear was found.
- The honey residue flag persists after clearance without evidence (F-11-01).
- Drying drops wet history but retains graded and heat-damage truth (F-11-02).

## Explicit non-re-probed statements
- No tests, lint, typecheck, `lat check`, full check, dispatcher probe or provider were run.
- All verdicts are source-derived; no runtime recovery outcome is claimed.
