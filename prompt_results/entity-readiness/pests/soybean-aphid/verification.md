# Verification: soybean_aphid

## Fixed evidence setup
- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime behaviour: **not re-probed**.

## Verified (source-verified)
- `PEST_PROFILES.soybean_aphid` values and host/stage gating (`pests.ts:363-376`).
- Live seeded insect pressure via `advancePestPressure` (`agronomy.ts:922-954`).
- `pestQ` into stand quality (`agronomy.ts:2026`).
- Beneficial targets/live suppression (`beneficials.ts:26-35`, `:335-383`).
- Same-mode resistance live (`application-constraints.ts:1805`, `agronomy.ts:617-723`).
- Spray gate (`field-work-resistance.ts:120-265`).
- Threshold alert (`pests.ts:634-699`, `observe-views.ts:3428`).
- Harvest settlement branch and pressure source (`crop-completion-harvest.ts:1234-1295`).

## Not verified
- Economic viability of a 365-day aphid season.
- Runtime dispatcher success.
- Second-season resistance carryover effect on profit.

## Evidence-class summary
- source-verified: all architecture and defect claims above.
- committed-artifact: none relied upon.
- runtime-probed: none.
- historical: none relied upon for current status.

## Queries used
- `rg -n "soybean_aphid" src/farmbench --include=*.ts`
- `rg -n "<symbol>" src/farmbench --include=*.ts` for the pest helper symbols.
- `rg -n "settledPestProfileId" src/farmbench --include=*.ts`
- `rg -n "resistanceFactorAfterSpray|fieldMoaResistance" src/farmbench --include=*.ts`
