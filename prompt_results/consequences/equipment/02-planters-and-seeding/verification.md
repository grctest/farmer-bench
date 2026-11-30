# Verification — planters and seeding

No runtime behavior was re-probed. No tests, lint, typecheck, `lat check`, full checks,
live providers, or fixed-seed public-dispatcher probes were executed; no calls were
made and no hashes exist. Every claim below is source-derived.

## Source checks performed

- Catalog: read `src/farmbench/catalog/data/equipment.json` rows for the three
  planters (operations `plant`, tractor mounts, required 75/150/150 hp, widths
  6.1/12.2/3.0 m, rates 5/9/3 ac/h, tiers T1/T2/T2, leads 0/21/28 d, potato crop scope,
  prices/used prices) and the starting fleet (opening `machineId == equipmentId`).
- Engine: `calibration.ts` (kinds incl. `planter`, 12% seed error, 8% planter fuel
  uplift, squared emergence penalty, bounded stack, ordinal lapse);
  `crop-completion.ts` (settlement consumes seed error, emergence, seedbed factor,
  frost/crusting/void terms); `crop-interventions.ts` (`plantingSeedbedFactor`,
  `downForceEstablishmentFactor`); `crop-operations.ts` (`machinePhysicsForOrder`);
  `soil-grading.ts` (`compactionUplift`); `timing-curves.ts`
  (`calibratedPlantingYieldFactor`, `calibratedPlantingSoilTempGate`,
  `crustingEmergenceLossFraction`, `replantTriggered`, `FINAL_PLANTING_VOID_FACTOR`);
  `work-order-planning.ts` (`plantingWindowsForCrop`, `plantingWindowDeadlines`,
  `outsideCatalogWindowWarning`, `plantingFrostStandFails`); `machinery.ts`,
  `machinery-system.ts`, `shop.ts`, `ledger.ts`, `scoring.ts` (wear/failure/repair/
  value/settlement as in the tractor audit); `SeedLotState` shape (no contamination
  field).
- Tools/registry: `configureMachineToolEntry` (+ `resolveFactoryOptions`,
  `factoryOptionCapabilityMismatch`, `factoryOptionsAdjustments`,
  `machineWeightFuelUpliftPct`), `calibrateToolEntry` + `calibrationKindsForMachine`,
  `repairToolEntries`, `machineryToolEntries`, scheduler `WORK_ORDER_OPERATIONS`
  (`plant` et al.), `createSchedulerSystem`, `operatorQualifiedForOperation`,
  `autoResumeDecision`.

## Symbols verified (definition + caller read)

`EQUIPMENT_OPERATIONS`, `planterSeedErrorPct`, `UNCALIBRATED_SEED_ERROR_PCT`,
`seedRateErrorPct`, `unevenEmergencePenaltyPct`,
`UNCALIBRATED_PLANTER_FUEL_UPLIFT_PCT`, `calibrationOverdue`, `CALIBRATION_KINDS`,
`calibrationFuelUpliftPct`, `applyCropWorkOrderCompletion`, `plantingSeedbedFactor`,
`downForceEstablishmentFactor`, `machinePhysicsForOrder`, `compactionUplift`,
`calibratedPlantingYieldFactor`, `calibratedPlantingSoilTempGate`,
`crustingEmergenceLossFraction`, `replantTriggered`, `FINAL_PLANTING_VOID_FACTOR`,
`plantingWindowsForCrop`, `plantingWindowDeadlines`, `outsideCatalogWindowWarning`,
`plantingFrostStandFails`, plus the shared wear/failure/repair/value/scheduler/ledger
symbols listed in the tractor verification (same definitions, planter callers checked).

## Design docs consulted

Non-test `lat.md/*.md` files plus root `README.md` and `CHANGELOG.md` as the
implementation map. No status taken from `plans/`, `deferred/` or prior audits.

## Year-boundary and replay assertions (source-derived, not executed)

- Day 365/730: hours, service/calibration ordinals, seed debt, compaction, failed/thin
  stands, crop-year history and receivables persist; no reset statement exists.
- Retry/replay: duplicate scheduler completion, reflection retry, shop completion and
  replay cannot double-consume seed or double-post wear, fuel, repair, crop effects or
  NAV.
- 730-day horizon required for multi-season compaction/stand-carry claims; no
  dispatcher probe was run to exercise them.

## Run identity

Seeds 1/2/3, ruleset `standard`, full observability, herd detail, baseline
perturbation, standard difficulty, pragmatist stance, 365-day horizon (730 for
year-boundary; `realism_v1` for zone/grid paths). Opening fleet as in README.

## Unverified items

- Any runtime dispatcher success path (explicitly not probed).
- Seed/fertilizer contamination, meter/box cleaning cost, fire and spill mechanics:
  absent among traced anchors; recorded as gaps rather than verified behavior.
- `seedRateSeedsPerAcre` and seed-population tables were not relied on (not re-read for
  this audit); population claims rest on the verified seed-error settlement instead.
