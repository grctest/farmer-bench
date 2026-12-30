# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. No runtime probe was run.

## Method

- Read all non-test Markdown directly under `lat.md/` (excluding `tests/` and
  `.cache/`) plus root `README.md` and `CHANGELOG.md`.
- Located every cited symbol with `grep`/`rg` and followed callers from
  `TOOL_REGISTRY` → `availableToolsForState` → `validateToolArgs` → handler →
  engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
- Fixed reference for any run: seed `scenario-farm-year`, ruleset `realism_v1`,
  scenario `farm-year-1y` (`scripted_farm_year`), horizon 365 days / 4 phases.
- Evidence classes: **source-verified** for all checks in this pass;
  `runtime-probed`: none; `committed-artifact`: none; `historical`: prior audit
  notes only.

## Source symbol anchors (present in the current tree)

| File | Symbols checked | Result |
|---|---|---|
| `src/farmbench/catalog/water.ts` | `loadWaterCatalog`, `waterSourceReliableFlowLpm`, `waterSourceDroughtAvailability`, `waterSourceCostCents`, `selectWaterSource` | all present |
| `src/farmbench/engine/water-rights.ts` | `acquireWaterRight`, `wellCapacityMm`, `checkIrrigationFeasibility`, `irrigationVolumeLitres`, `irrigationEnergyCostCents`, `irrigationStageWeight`, `irrigationWindowAdvice`, `frostPlantingGate`, `frostProtectionOutcome`, `winterisationStatus`, `burstPipeOutcome`, `BURST_PIPE_REPAIR_COST_CENTS`, `fieldWaterSetbackCheck`, `fieldWaterBudgetView`, `frostGuardActiveOn`, `applyIrrigateCompletion` | all present |
| `src/farmbench/engine/variable-irrigation.ts` | `setVariableIrrigation`, `variableIrrigationFactor` | present |
| `src/farmbench/engine/sensor-irrigation.ts` | `sensorIrrigationAdvice` | present |
| `src/farmbench/engine/water-operations.ts` | `advanceWaterOpsNight`, `setDrainageOutlet`, `setDrainageBlocked` | present |
| `src/farmbench/tools/registry/water.ts` | `waterToolEntries` | present |
| `src/farmbench/engine/tile-drainage.ts` | `DEFAULT_TILE_SYSTEM`, `validateTileSystem`, `installTile`, `tileDrainageForSoilWater`, `effectiveDrainageCoefficientMmPerDay`, `tileReopensField`, `drainedWaterloggingFactor`, `drainageTrafficabilityGain`, `decayTileCondition`, `tileAnnualMaintenanceCents`, `waterwayAnnualMaintenanceCents`, `tileBlowoutProbability`, `stormTileBlowoutProbability`, `applyTileBlowout`, `repairTileBlowout`, `waterwayConveyanceShare`, `waterwaySedimentLossKgHa` | all present (`decayTileCondition` module-private) |
| `src/farmbench/engine/tick.ts` | `runTick` | present |
| `src/farmbench/engine/observe.ts` | `buildObservation` | present |
| `src/farmbench/engine/ledger.ts` | `postLedgerEntry` | present |
| `src/farmbench/engine/state/invariants.ts` | `assertStateInvariants` | present |
| `src/farmbench/engine/agronomy-field-weather.ts` | `blowoutProbabilityForField` | present |
| `src/farmbench/engine/soil.ts` | `slopePctForField`, `coverFractionForField` | present |
| `src/farmbench/engine/calibrated-weather.ts` | `majorFloodTrafficabilityDays` | present |

## Registry / availability checks

| Tool | Order | Domain | Phase | Read-only | Duplicate name |
|---|---|---|---|---|---|
| `install_tile` | 19 | `field_work` | `M/A/E` | no | none |
| `get_drainage_status` | 60.01 | `operations` | `*` | yes | none |
| `repair_tile` | 60.02 | `operations` | `M/A/E` | no | none |
| `get_drainage_risk` | 1.91 | `observe` | `*` | yes | none |
| `get_water_status` | 103 | `water` | `*` | yes | none |
| `manage_water_ops` | 105.1 | `water` | `M/A/E` | no | none |
| `irrigate_field` | 15.1 | `field_work` | `M/A/E` | no | none |
| `winterise_irrigation` | 15.15 | `field_work` | `M/A/E` | no | none |

No duplicate `name:` literal exists across `src/farmbench/tools/registry/*.ts`.

## Schema parity

- `install_tile` provider schema is generated from
  `TOOL_ARG_KEYS_BY_NAME.install_tile` (from `input-schema-fallbacks.json`),
  which declares `fieldId`/`field_id`, `spacingM`, `depthM`,
  `drainageCoefficientMmPerDay`, `tileCondition`, `waterwayCondition`,
  `waterwayFraction`, `wetSpotFraction` — matching every key the handler reads.
- `manage_water_ops` uses `schemaWithExtraArgs('manage_water_ops','water',...)`
  with `action` constrained to
  `frost|trough|heater|pivot|outlet|block|unblock|status|winterise`.
- `get_drainage_status`'s second unknown-field branch is unreachable (F-09).

## lat.md references

`lat.md/land-water.md`, `lat.md/catalog-domains.md`, `lat.md/weather.md`,
`lat.md/crops.md`, `lat.md/information-programs.md`, `lat.md/scoring.md`,
`lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`,
`lat.md/tool-plumbing.md`, `lat.md/tools.md` — all present and read.

## Summary

- Source anchors checked: all present.
- Duplicate registrations: 0.
- Lat.md unresolved references from the prompt: 0.
- Runtime probe: not performed (no operator authorization).
- Findings: 1 High, 4 Medium, 4 Low (see `findings-and-fixes.md`).
