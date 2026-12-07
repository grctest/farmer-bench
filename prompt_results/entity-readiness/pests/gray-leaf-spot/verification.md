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
