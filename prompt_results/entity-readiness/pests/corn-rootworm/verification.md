# Verification: corn_rootworm

## Fixed evidence setup
- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime behaviour: **not re-probed** (no dispatcher probe authorized).

## What was verified (source-verified)
- `PEST_PROFILES.corn_rootworm` values and host/stage gating (`pests.ts:349-362`).
- Seeded bounded insect pressure via `advancePestPressure` in
  `pestPressureComponents` (`agronomy.ts:922-954`, `pests.ts:87-116`).
- `pestQ` persisted into stand quality (`agronomy.ts:2026`).
- Beneficial targets and live suppression (`beneficials.ts:26-55`, `:335-383`;
  `agronomy.ts:814-832`).
- Same-mode resistance live (`application-constraints.ts:1805`,
  `agronomy.ts:617-723`, `spatial-nutrients-spray-health.ts:861`).
- Spray gate: fresh scout, threshold, resistance (`field-work-resistance.ts:120-265`).
- Threshold alert (`pests.ts:634-699`, `observe-views.ts:3428`).
- Harvest settlement branch and its pressure source
  (`crop-completion-harvest.ts:1234-1295`).

## What could not be verified
- Economic viability of a 365-day rootworm season (requires a full-seed run).
- Runtime success of any dispatcher path (no probe).
- Whether the second-season resistance penalty materially changes profit.

## Evidence-class summary
- source-verified: all architecture and defect claims above.
- committed-artifact: none relied upon.
- runtime-probed: none.
- historical: none relied upon for current status.

## Queries used (rg patterns)
- `rg -n "corn_rootworm" src/farmbench --include=*.ts`
- `rg -n "<symbol>" src/farmbench --include=*.ts` for `advancePestPressure`,
  `pestDegreeDayPressure`, `pestDailyGrowth`, `pestLossBand`,
  `projectResistanceTrajectory`, `pestTreatmentDecision`, `pestSettledValueFactor`,
  `pestCropValueCentsPerAcre`, `pestObservationAlerts`, `diseaseInfectionPressure`,
  `economicThresholdPressure`, `pestSettlementEconomics`.
- `rg -n "settledPestProfileId" src/farmbench --include=*.ts`
- `rg -n "resistanceFactorAfterSpray|fieldMoaResistance" src/farmbench --include=*.ts`
