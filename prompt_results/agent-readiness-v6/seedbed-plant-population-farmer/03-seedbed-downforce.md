# 03 — Seedbed and downforce

Stage goal: tune planter depth, downforce, seed plate, meter setting, tender cleanout and
implement weight / tyre pressure; trace `plantingSeedbedFactor` and the plate/meter setup
into the stand.

## Stage verdict

**Not functional on the default (zoned) path — mechanically live only on whole-field**
(source-verified). `plantingSeedbedFactor`, `downForceEstablishmentFactor`,
`plateMeterEstablishmentFactor` and `compactionAfterPass` are all live, but only inside
`applyPlantCompletion` (the whole-field commit). Every default opening field carries two
zones, so `createPlantingWorkOrder` branches to `createZonedPlantingWorkOrder`, which
accepts these arguments, **discards them from `effectData`**, and commits through
`applyZoneDECommit → plantZone`, which never calls any of the establishment factors.
An agent that tunes depth/downforce/plate/meter/tender/weight gets `OK`, a charged ticket,
and a stand with none of it applied.

## Evidence matrix

| Gate | Public surface (schema) | Registration / availability | Handler | Engine mutation | Scheduler/Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Planter depth | `plant_field` `planterDepthIn`/`planterDepth` (declared, closed schema) | `field-work.ts:255` | whole-field: validated `(0,10]`, written to `effectData`; zoned: **accepted, not read** | whole-field: `planterDepthFactor` inside `plantingSeedbedFactor` | whole-field completion only | whole-field `cropStand.planterDepthIn` | — | — | `crop-interventions.ts:52`; `crop-completion.ts:1028`; `registry-work-order-planting.ts:1861-2230` | source-verified |
| Downforce | `plant_field` `downForcePsi`/`down_force_psi`/`downForce` | same | whole-field: stored; zoned: **accepted, not read** | `downForceEstablishmentFactor(downforce, saturation, weightKg)` | whole-field completion only | whole-field `cropStand.downForcePsi` | — | — | `crop-interventions.ts:133`; `crop-completion.ts:1028` | source-verified |
| Seed plate | `plant_field` `seedPlateId` | same | whole-field: hard refusal `PLATE_MISMATCH` (enablingTool `configure_machine`); zoned: **no validation, no storage** | whole-field `plateMeterEstablishmentFactor` (wrong plate ×0.7, floor 0.5) | — | whole-field effectData | whole-field refusal code | — | `crop-completion.ts:468`, `:979` | source-verified |
| Meter setting | `plant_field` `meterSetting` | same | whole-field: hard refusal `METER_MISMATCH`; zoned: **no validation** | `plateMeterEstablishmentFactor` (wrong meter ×0.9) | — | whole-field effectData | whole-field refusal code | — | `crop-completion.ts:468`, `:979` | source-verified |
| Tender cleanout | `plant_field` `tenderCleanoutVerified` | same | whole-field: refusal `TENDER_CLEANOUT_REQUIRED` when prior crop differs; zoned: **no validation** | whole-field setup factor ×0.97 when unverified | — | whole-field effectData | whole-field refusal code | — | `crop-completion.ts:979`; `registry-work-order-planting.ts:1180-1230` | source-verified |
| Implement weight | `configure_machine` `implementWeightKg`/`implement_weight_kg` | `machinery-configure.ts:148`, phase `M/A/E` | validated 0..20000, stamped on `machine.configure.implementWeightKg` | read by `compactionAfterPass` (whole-field only) | whole-field completion only | `machine.configure` | — | — | `machinery-configure.ts:520-584`; `crop-completion.ts:1203` | source-verified |
| Tyre pressure | `configure_machine` `tyrePressureKpa`/`tyre_pressure_kpa` | same | validated 40..300, stamped on `machine.configure` | `compactionAfterPass` | whole-field only | `machine.configure` | — | — | `machinery-configure.ts:572-584` | source-verified |
| Seedbed factor consumption | internal | — | callers: `applyPlantCompletion` only | `plantingSeedbedFactor({ depthCm, population, downforcePsi, saturation, seedbedPrepared, seedbedYearIndex, seedbedQuality })` | scheduler whole-field completion | `circuit` → `yieldPotential` | — | affects `growingCropValueCents` | `crop-interventions.ts:52`, `crop-completion.ts:1028` | source-verified |
| Saturation input | `field.soil` WFPS | — | `waterFilledPoreSpace` | `downForceEstablishmentFactor` heavy/saturated and light/dry knees | — | — | — | — | `crop-interventions.ts:133`; `soil.ts` | source-verified |

## Zoned-path gaps (source-verified)

`createZonedPlantingWorkOrder` (`registry-work-order-planting.ts:1861`) builds `effectData`
at `:2177-2225` with `cropId, seedUnits, seedUnit, populationFactor, seedQuality,
seedExpenseCents, replant, seedLotId, seedSkuId, rowSpacingM, trafficOverride, variety*,
bookingId`. It contains **none** of: `planterDepthIn`, `targetPopulationPerAcre`,
`downForcePsi`, `seedPlateId`, `meterSetting`, `tenderCleanoutVerified`,
`implementWeightKg`, `tyrePressureKpa`, `trafficLaneId`.

`applyZoneDECommit` (`crop-zone-commit.ts:1089`, `case 'plant'` at `:1115-1348`) passes
`cropId, day, yearIndex, zoneAcres, soilTempC, catalogMaxYield, referencePrice, yieldUnit,
standKind, standLifeYears, establishmentCost, expectedCutsPerYear, gddTarget, base/upper
temp, variety*, cuttingPlan, populationFactor, finalStandFraction, seedQuality, seedLotId,
rowSpacingM, priorHistory, plantBack*` into `plantZone`. It passes **no** depth, downforce,
target population, plate/meter, tender, compaction or traffic-lane input.

`plantZone` (`crop-zones.ts:503`) does accept optional `targetPopulationPerAcre`,
`planterDepthIn`, `downForcePsi` and writes them onto the stand **only when supplied** — and
`applyZoneDECommit` never supplies them. `plantingSeedbedFactor` has exactly one caller
(`crop-completion.ts:1028`, whole-field).

Consequence: the establish-from-seedbed model in this persona is inert on the shipped
default layout, and no warning/`ignoredArgs` is returned to signal it (only
`populationFactor` and `forecastMinC` are added to `ignoredArgs` at
`registry-work-order-planting.ts:2310-2315`).

## Gate summary

| Gate | Result |
|---|---|
| Exposed | yes — arguments and `configure_machine` inputs are declared |
| Reachable | yes — accepted without error |
| Executed | **no on zoned** — handler accepts then drops the values; whole-field works |
| Effective | **no on zoned** — depth/downforce/plate/meter/tender/compaction never reach the stand |
| Observable & recoverable | no — silent drop, no `ignoredArgs`, no warning |
| Settled & durable | n/a — factors never computed |
| Repeatable & economical | no — agent pays full seed for an untuned stand |

## Findings touched

- F-SP-04 (Critical: zoned plant drops every seedbed/downforce/plate/meter/tender/compaction arg)
- F-SP-03 (Medium: plate/meter/tender hard refusals absent on zoned path)

## Post-remediation status (2026-12-31)

**Functional.** F-SP-04 and F-SP-03: a shared `parsePlantingSetup` helper parses and
validates plate/meter/tender/implement-weight/tyre/lane arguments for both field shapes,
the zoned `effectData` carries every establishment argument, and `applyZoneDECommit`
multiplies the zone yield potential by the same `plantingSeedbedFactor` and
plate/meter/tender setup factor the whole-field planter prices. Mismatched plates/meters
and an unverified tender cleanout are hard refusals on the zoned path. Verified in
`tests/unit/agent-readiness-v6-seedbed-plant-population-farmer.test.ts`.
