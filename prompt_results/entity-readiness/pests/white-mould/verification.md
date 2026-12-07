# White mould (`white_mould`) — verification

## Fixed evidence setup
- Seed: `42`
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- **Runtime behaviour: not re-probed.** Source-only audit. No `bun test`, no full check chain, no live provider, no `lat` CLI, no dispatcher probe.

## What was verified (source-verified)
- `PEST_PROFILES.white_mould` values and host/stage gating (`pests.ts:392-406`).
- Pressure math: `pestDegreeDaysForDay`, `leafWetnessHours`, `pestDegreeDayShare`, `diseaseInfectionPressure` (`pests.ts:749-902`).
- Live path: `cropWeatherStress`→`infectionPressure` (`crop-zones.ts:1617-1658`), telemetry (`agronomy.ts:1973-2074`), `fieldPestQuality` factors (`agronomy.ts:1631-1674`), soybean harvest branch and lot value (`crop-completion-harvest.ts:1004-1266`).
- Advisory-vs-live classification of `pestDegreeDayPressure`, `pestDailyGrowth`, `pestLossBand`, `projectResistanceTrajectory`, `pestTreatmentDecision`.
- Resistance live path and constants (`application-constraints.ts:1794-1824`, `agronomy.ts:617-726`).
- Beneficial/wildlife live vs advisory helpers (`beneficials.ts:283-356`, `wildlife.ts:330`, `wildlife.ts:506`).
- Spray gates and rejection codes (`field-work.ts:364-446`, `field-work-resistance.ts:120-269`, `registry-work-orders.ts:1950-2084`).
- Observation/alert surface (`observe-alerts.ts:1246-1299`, `observe-alerts.ts:1930-1954`, `observe-views.ts:3428`).

## What could not be verified
- Actual 365-day economics (yield/grade saved vs 2,800¢/acre spend and resistance carryover) — requires a dispatcher run, which was not authorised.
- Second-season persistence end-to-end — reasoned from `priorYearSpraysByMode` but not executed.
- Whether a real spray activation posts cash at execution vs creation for sprays (only `release_beneficials`/winterisation cash checks were confirmed).
- Downstream sale-outlet enforcement beyond confirming the lot carries grade/value (not traced through every buyer).

## Queries / commands used
- `grep` of `diseaseInfectionPressure|advancePestPressure|sclerotiniaDiseasePressure|pestSettlementEconomics|pestObservationAlerts|fieldMoaResistance|resistanceFactorAfterSpray|projectResistanceTrajectory|pestDegreeDayPressure|pestDailyGrowth|pestLossBand|pestTreatmentDecision|profileForCropState|cropSprayWindowAlert|economicThresholdPressure|beneficialSuppression|cropRelevantBeneficialSuppression|wildlifeFieldFactor|beneficialFieldFactor` across `src`.
- `grep` of `pestDailyGrowth`, `settledPestProfileId`, `blightPressure`, `diseaseGrade`, `infectionPressure|leafWetnessHours`.
- Direct `read` of the cited files and ranges.
- `rg` was unavailable in the environment (`rg: command not found`); the grep tool was used instead.

## Evidence-class summary
- source-verified: all findings WM-1..WM-7 and the stage matrices.
- committed-artifact: `lat.md/precision-agronomy.md` statements used only as intent, not as proof of current behaviour.
- runtime-probed: none.
- historical: prior finding IDs V-03/V-04/V-05 referenced by the prompt; not relied on for current status.

## Overall verdict
**Partially functional.** Technical support partial; economic viability **not verifiable** from source alone.
