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

## Enhancement pass

Re-verified against current source:

- Profile and host/stage gate: `pests.ts:363-376`, `:547-553`.
- Live pressure and quality: `pestPressureComponents` (`agronomy.ts:873-981`),
  `fieldPestQuality` (`:984-1090`), `pestQ` into the quality product
  (`:2026`), telemetry write (`:1973-1974`).
- Settlement: `crop-completion-harvest.ts:1004-1028` (soybean infection
  branch), `:1235-1253` (settlement profile and value factor), `:1280-1289`
  (`pestEconomics`), `:1463-1469` (stored on the lot), persisted id
  `agronomy.ts:2059-2073`.
- Alert surfaces: `pestObservationAlerts` (`pests.ts:634-699`), published at
  `observe-views.ts:3428`; forecast (`observe-alerts.ts:1916-1957`).
- Beneficials/wildlife/resistance: `beneficials.ts:24-57`, `:283-357`,
  `wildlife.ts:322-339`, `:506-532`, `agronomy.ts:617-726`, `:1653-1661`,
  `application-constraints.ts:1793-1826`,
  `spatial-nutrients-spray-health.ts:861`, `state/invariants.ts:637`.

What changed: NEW-01 was added - `pestObservationAlerts` does not filter
scouting history by focus, so nutrient/moisture/stand paid visits (which also
record a `pressure`, `info-records.ts:54-85`) can raise a pest spray alert.
The five original findings were confirmed.

Queries used (grep/read only): the symbol greps above plus
`toScoutingObservationState|appendFieldScoutingObservation`,
`pestScoutingAccumulatedPressure|pestObservationAlerts`, and
`weedCompletionCharges|pestTreatmentChargeCents`.

Evidence-class summary for this pass: source-verified for every claim;
committed-artifact 0; runtime-probed 0 (runtime not re-probed); historical 0.

Could not verify: runtime dispatcher success, 365-day terminal state and
economic viability - SA-M1 blocks a trustworthy profit figure.
