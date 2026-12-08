# Verification: gray_leaf_spot

## Fixed evidence setup
- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime behaviour: **not re-probed**.

## Verified (source-verified)
- `PEST_PROFILES.gray_leaf_spot` values incl. 12 h wetness threshold (`pests.ts:377-391`).
- Live infection pressure: `diseaseInfectionPressure` in `crop-zones.ts:1645-1666`,
  persisted to `stand.infectionPressure` (`agronomy.ts:1973-1974`).
- Harvest settlement: `diseaseSeverityYieldFactor` with profile max loss
  (`crop-completion-harvest.ts:1008-1028`), applied to lot value.
- Degree-day band advisory-only (`pests.ts:905-923`).
- No beneficial targets the disease (`beneficials.ts:26-55`, `:335-358`).
- Same-mode resistance live (`application-constraints.ts:1805`, `agronomy.ts:617-723`).
- Spray gate (`field-work-resistance.ts:120-265`).
- Wetness alert (`observe-alerts.ts:1246-1252`).

## Not verified
- Economic viability of a 365-day gray-leaf-spot season.
- Runtime dispatcher success.
- Second-season repeatability under real weather draws.

## Evidence-class summary
- source-verified: all architecture and defect claims above.
- committed-artifact: none relied upon.
- runtime-probed: none.
- historical: none relied upon for current status.

## Queries used
- `rg -n "gray_leaf_spot" src/farmbench --include=*.ts`
- `rg -n "<symbol>" src/farmbench --include=*.ts` for the pest helper symbols.
- `rg -n "infectionPressure" src/farmbench/engine --include=*.ts`
- `rg -n "resistanceFactorAfterSpray|fieldMoaResistance" src/farmbench --include=*.ts`

## Enhancement pass

Re-verified against current source (no runtime re-probe): profile row
(`pests.ts:377-391`), stage gate and profile selection (`pests.ts:514-561`),
live infection pressure (`crop-zones.ts:1617-1668`,
`agronomy.ts:1973-1974`), harvest loss and economics
(`crop-completion-harvest.ts:1008-1028`, `:1235-1289`),
`diseaseSeverityYieldFactor` default (`yield.ts:452-464`), beneficial targets
(`beneficials.ts:24-57`, `:335-357`), advisory helpers (`pests.ts:905-923`,
`:1062`, `:1192`) and the treatment-cost charge path
(`agronomy.ts:770-812`).

Not re-verified: dispatcher success, 365-day economics and second-season
repeatability; no probe was authorised.

Queries/reads used in this pass: grep `gray_leaf_spot`, `settledPestProfileId`,
`profileForCropState`, `diseaseSeverityYieldFactor`,
`beneficialSuppression|cropRelevantBeneficialSuppression`,
`pestDegreeDayPressure|pestDailyGrowth|projectResistanceTrajectory`,
`pestTreatmentChargeCents|weedCompletionCharges`; direct reads of the cited
ranges.

Evidence-class summary: source-verified for all enhancement dispositions; 0
committed-artifact, 0 runtime-probed, 0 historical.
