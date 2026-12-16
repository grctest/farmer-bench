# Verification - corn_rootworm

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/pest-01-corn-rootworm.md` in full.
- Source anchors: `engine/pests.ts` (`PEST_PROFILES`, `pestDegreeDayPressure`,
  `pestDailyGrowth`, `pestLossBand`, `projectResistanceTrajectory`,
  `pestTreatmentDecision`, `pestSettlementEconomics`, `pestObservationAlerts`,
  `profileForCropState`), `engine/agronomy.ts` (`advancePestPressure`,
  `fieldMoaResistance`), `engine/crop-completion-harvest.ts`,
  `engine/application-constraints.ts#resistanceFactorAfterSpray`,
  `engine/beneficials.ts#beneficialSuppression`, `engine/wildlife.ts#wildlifeFieldFactor`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; pressure, settlement and resistance are
source-live; the degree-day band stays advisory and economics are unmeasured.
