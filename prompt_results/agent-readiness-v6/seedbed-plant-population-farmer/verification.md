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

## Enhancement pass

Re-verified against current source (no runtime probe; `bun test`, harness, model provider and
lat CLI were not run):

- SP-01: **invalidated**. `get_field_status` now emits `targetPlantsPerAcre`
  (`observability.ts:640-645`) and an `establishment` block with `populationFactor`
  (`observability.ts:1145-1150`, built by `w3-read-tools.ts:84-104`).
- SP-02: **confirmed**. `plantingSeedbedFactor` still falls back to `rawSeedsPerAcre` when
  `seedRateSeedsPerAcre` returns null (`crop-interventions.ts:82-91`).
- SP-03: **confirmed**. `SEEDEBED_ESTABLISHMENT_BONUS_PCT = 0.08` (`crop-interventions.ts:126`)
  is still used as a fraction and as the cap (`:117`, `:121`).
- SP-04: **corrected refs**. Hard gates confirmed at `registry-work-order-planting.ts:1168`,
  `:1185`, `:1204` (originally cited as `:1162`, `:1179`, `:1197`).
- SP-05: **confirmed**. `crustingStandFactor` (`timing-curves.ts:233`) hard-codes `'loam'`
  (`:244`) and has no caller.

Grep/read queries used in this pass: `SEEDEBED_ESTABLISHMENT_BONUS_PCT`,
`crustingStandFactor`, `PLATE_MISMATCH|METER_MISMATCH|TENDER_CLEANOUT_REQUIRED`,
`targetPlantsPerAcre`, `populationFactor`, `establishmentBlockFor`, `assertSeedPopulations`,
`get_seed_population_guide`; direct reads of `crop-interventions.ts`, `timing-curves.ts`,
`observability.ts`, `w3-read-tools.ts`, `registry-work-order-planting.ts`, `crop-completion.ts`.

Could not re-verify: economic viability, thin-stand NAV discounting and queued-order
exclusion (need a 365-day run). Evidence classes: all enhancement claims are
**source-verified**; none is runtime-probed or committed-artifact.
