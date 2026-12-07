# Verification -- seedbed and plant-population farmer

## What was verified

- `plantingSeedbedFactor` consumes depth, population, downforce and the **real** saturation
  (`crop-completion.ts:1019` passes `field.soil.saturation`; `crop-interventions.ts:52`).
- Plate/meter/tender-cleanout mismatches hard-block with `enablingTool`
  (`registry-work-order-planting.ts:1162`, `:1179`, `:1197`).
- Population validation, band rejection and capping (`registry-work-order-planting.ts:931`,
  `:951`, `:996`).
- Seed debited only on a bound order (`:1569`); auto-bind/queue via
  `bindRunnableCropWorkOrder` (`registry-work-orders.ts:2514`).
- Crusting uses real texture (`crop-zones.ts:1585`); `replantTriggered` is guarded by
  `hasReplantTriggerForCrop` (`crop-zones.ts:1606`, `observability.ts:2707`).
- `crustingStandFactor` is a deprecated wrapper (`timing-curves.ts:233`).

## What was not verified

- No runtime dispatch, no 365-day season, no NAV reconciliation. Runtime: **not re-probed**.
- Whether thin-stand value is discounted correctly and queued orders excluded from NAV.
- Profitability of population/downforce tuning.

## rg / grep queries used

- `seedRateSeedsPerAcre|targetPopulationPerAcre|plantingSeedbedFactor|downForceEstablishmentFactor`
- `crustingStandFactor|crustingEmergenceLossFraction|frostKillFactor|replantTriggered\(`
- `seedPlateId|meterSetting|tenderCleanoutVerified`
- `get_replant_advice|get_seed_population_guide`
- `export function growingCropValueCents|export function createCropStand|export function applyCropWorkOrderCompletion`

## Evidence summary

Material claims are **source-verified** (file:line). No claim is runtime-probed or
committed-artifact. Economic verdict: **not established**.

## Fixed setup

seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
