# 04 — Settings and calibration

## Scope

The provisional 0.02 gal/bu/point fuel rate against the calibrated 0.018–0.022
band, the 500 bu/h capacity, a calibration action/value, the 60 °C heat-damage
setting, observability and fail-safe out-of-band handling.

## Trace

| Gate | Tool / action & schema | Registration / availability | Handler | Engine mutation | Persisted state / invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Air-temperature setting | `manage_storage action=set_drying_temp` (`cropId`, `temperatureC`) | `storageToolEntries` 25 | `setDryingTemp` | `setDryingAirTempC` stores `airTemperatureC` capped at crop ceiling | `state.dryer.airTemperatureC` | `get_storage_status` publishes `airTemperatureC`, `maxAirTemperatureC` | none | `src/farmbench/engine/drying.ts#setDryingAirTempC` | `source-verified` |
| Effective temperature | `dry_batch` | same | `dryBatch` | `effectiveDryingAirTempC` defaults an unset dryer to the crop ceiling | n/a | `dryingTempSource: 'persisted_dryer_state'` | none | `src/farmbench/engine/drying.ts#effectiveDryingAirTempC` | `source-verified` |
| Fuel calibration | n/a | no action | none | `DRYER_FUEL_GALLONS_PER_BU_PER_POINT` = midpoint 0.02 | constant | point value only | none | `src/farmbench/engine/calibrated-livestock.ts#dryingFuelGalPerBuPerPoint` | `source-verified` |
| Capacity | `dry_batch` engine cap | same | `planDryerBatch` | 500 bu/h provisional, 5,000 bu/call cap | `DryerState.capacityBuPerHour` | `maxBushelsPerPass`, `capacityBuPerHour` | none | `src/farmbench/engine/drying.ts#planDryerBatch` | `source-verified` |
| Out-of-band setting | `set_drying_temp` request | same | `setDryingTemp` | clamps to crop ceiling (`capped: true`) rather than failing | persisted capped value | `capped`/`maxDryingAirTempC` | none | `src/farmbench/engine/drying.ts#setDryingAirTempC` | `source-verified` |
| Calibration bounds | invariant | `assertStateInvariants` | `assertDryerAssetState` | allows `fuelLitresPerBu` 0..100, capacity 0..100,000 | — | — | — | `src/farmbench/engine/state/invariants-extra.ts#assertDryerAssetState` | `source-verified` |

## Evidence matrix

| Gate | Result | Detail |
|---|---|---|
| Exposed | partial | temperature settable; no calibration action |
| Reachable | yes | `manage_storage` always available |
| Executed | yes | `setDryingAirTempC` writes and reports `capped` |
| Effective | partial | 0.02 is the calibrated midpoint; agent never sees the band |
| Observable | partial | setpoint + ceiling published; no band/provisional label |
| Settled / durable | yes | setpoint persists on `state.dryer` |
| Repeatable | yes | setpoint survives tick/year |
| Fail-safe out-of-band | partial | a > ceiling request is silently capped (no error), which also makes the overheat path impossible |

## Key arithmetic

- `dryingFuelGalPerBuPerPoint()` = round(((0.018 + 0.022) / 2) × 10000) / 10000
  = **0.02** gal/bu/point. The provisional figure and the calibrated midpoint
  coincide; they are not distinct controls.
- `DRYER_FUEL_GALLONS_PER_BU_PER_POINT` is the derived alias, so the live rate
  follows a band change automatically.

## Status

- Outcome: **Partially functional**. Findings GD-04, GD-06, GD-13.
