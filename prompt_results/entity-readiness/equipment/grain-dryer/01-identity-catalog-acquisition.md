# 01 — Identity, catalog and acquisition

## Scope

One stable dryer asset, its `DryerState` (capacity / fuel), the provisional
500 bu/h and 0.02 gal/bu/point figures against the calibrated 0.018–0.022 band,
the distinct `grain_dryer_controller` automation asset, cash/owner-hour
acquisition, provisional-vs-calibrated visibility and caller control of
capacity/fuel.

## Trace

| Gate | Tool / action & schema | Registration / availability | Handler | Engine mutation | Persisted state / invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Asset identity | `manage_storage action=set_drying_temp` (`cropId`, `temperatureC`/`airTemperatureC`) | `storageToolEntries` order 25, `storage` domain, phase `M/A/E`, no `available` predicate | `setDryingTemp` | `setDryingAirTempC` creates `state.dryer` with id `dryer-on-farm` if absent | `DryerAssetState` in `state/types.ts`; `assertDryerAssetState` runs in `assertStateInvariants` | `get_storage_status` and `buildObservation` publish `dryer` block | none | `src/farmbench/engine/drying.ts#setDryingAirTempC` | `source-verified` |
| Capacity / fuel | `dry_batch` (`lotId`, `targetMoisturePct`, `availableHours`, `structureId`) | same `manage_storage` entry | `dryBatch` | `resolveDryer` reads persisted or provisional `{500, 0.02}` | `DryerState` (`capacityBuPerHour`, `fuelLitresPerBu`) | `dryingRows` in `observe-views-slices.ts` publish `capacityBuPerHour`, `fuelGallonsPerPoint` | none | `src/farmbench/tools/registry/storage.ts#resolveDryer` | `source-verified` |
| Provisional vs calibrated | n/a | no tool action | none | `DRYER_FUEL_GALLONS_PER_BU_PER_POINT = dryingFuelGalPerBuPerPoint()` = 0.02 | constant only | point value only, no band/provisional label | none | `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_MACHINERY` | `source-verified` |
| Automation asset | `buy_automation` (`assetKind`/`kind`, `linkedId`) | `operations`, phase `M/A/E`; schema keys `action, assetKind, kind, linkedId` | `buy_automation` handler | `buyAutomationAsset` | `extendedSystems.automationAssets.assets` (one per kind) | `get_automation_status` | equipment debit / cash credit 900,000 c | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` | `source-verified` |
| Acquisition / build | none for dryer; `build_structure` has 4 kinds | `structuresToolEntries` | `build_structure` | `buildFixedStructure` | `state.structures` only | — | — | `src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_BUILD_SPECS` | `source-verified` |

## Evidence matrix

| Gate | Result | Detail |
|---|---|---|
| Exposed | Partial | `manage_storage` admits `set_drying_temp`, `refuel_dryer`, `dry_batch`; `buy_automation` admits `grain_dryer_controller` |
| Reachable | Partial | provisional profile works with no asset; controller needs 60 ac (opening is 40 ac) and 900,000 c |
| Executed | Partial | a persisted `state.dryer` is only created as a side-effect of `set_drying_temp` (free) |
| Effective | Partial | capacity/fuel consumed by `planDryerBatch`/`estimateDrying` |
| Observable | Partial | dryer block + drying rows published; band and provisional label absent |
| Settled / durable | Partial | controller debit posts once; no dryer acquisition cost/NAV |
| Repeatable / economical | Not verified | no runtime probe; dryer is effectively free |

## Caller control check

`dryBatch` collects `capacityBuPerHour`, `fuelLitresPerBu`, `rateCentsPerBu`,
`dryingTempC`, `exposureHours` into `ignoredArgs`; `resolveDryer` ignores state
unknown keys. A caller cannot set capacity or fuel.

## Status

- Outcome: **Partially functional** (identity and controller exist; acquisition and
  calibration provenance do not). Findings GD-01, GD-06, GD-11.
