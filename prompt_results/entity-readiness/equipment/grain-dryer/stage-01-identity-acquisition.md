# Stage 1 - Identity, catalog and acquisition

Verdict: **Partially functional** (source-verified). Finding **GD-06** (High).

## Claim under test

The dryer is a fixed asset whose `DryerState` carries `capacityBuPerHour` and `fuelLitresPerBu`; provisional 500 bu/h and 0.02 gal/bu/point against a calibrated 0.018-0.022 band. The asset resolves to one stable id; `grain_dryer_controller` is a distinct reachable automation option, not a shadow registration; acquisition or build debits cash and owner hours once; provisional vs calibrated is visible; a caller cannot set capacity or fuel arbitrarily.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Dryer state | `src/farmbench/engine/drying.ts#DryerState` 39-42 (`capacityBuPerHour`, `fuelLitresPerBu`); `src/farmbench/engine/state/types.ts#DryerAssetState` 587-595 (`id`, capacity, fuel, `conditionPct`, `outOfService`, `airTemperatureC`, `fuelGallonsAvailable`, `fullResaleValueCents`) | source-verified |
| Provisional capacity | `drying.ts#PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR` 368 = 500; `#MAX_DRYER_BUSHELS_PER_CALL` = 500*10 | source-verified |
| Fuel rate | `#DRYER_FUEL_GALLONS_PER_BU_PER_POINT` 384 = `dryingFuelGalPerBuPerPoint()`; band `{min: 0.018, max: 0.022}` in `src/farmbench/engine/calibrated-livestock.ts` 536, midpoint 0.02 at 556-562 | source-verified |
| Caller capacity ignored | `dry_batch` (`src/farmbench/tools/registry/storage.ts` 1217-1223) echoes `capacityBuPerHour`, `fuelLitresPerBu`, `rateCentsPerBu`, `dryingTempC`, `exposureHours` as `ignoredArgs`; `resolveDryer` reads `state.dryer` | source-verified |
| Controller automation | `grain_dryer_controller` is an `AUTOMATION_ASSET_KIND` with a profile (`automation-profiles.ts` 125-133: 900,000c capital, 70,000c/yr, 8 kW, min 60 acres) bought through `buy_automation` and executed by `automation-effects.ts` 820 | source-verified |
| Acquisition | **None** - no tool in `src/` writes `state.dryer` | source-verified |

## GD-06 (High): the dryer fixed asset cannot be acquired, sold or valued

`state.dryer` has no writer in the tool layer: `grep` over `src/farmbench/tools` finds only reads (`dry_batch`, `refuel_dryer`), while `serviceDryer` (`infrastructure-assets.ts` 2638-2682), `dryerResaleValueCents` / `dryerAuctionSettlement` / `withDryerDisposed` (`machinery.ts` 2145-2179) have no production callers (tests only). The standard opening scenario creates no dryer. Consequences:

- `dry_batch` runs on `resolveDryer`'s provisional 500 bu/h fallback and never uses `DryerAssetState.conditionPct`, `airTemperatureC` or `fuelGallonsAvailable`;
- a bought `grain_dryer_controller` idles with `AUTOMATION_NO_DRYER` (`automation-effects.ts` 593-601);
- the dryer is absent from NAV (`scoring.ts` has no dryer), observation, weather/flood damage and invariants;
- the 900,000c controller can be purchased but the 800,000c-class dryer it controls cannot.

Fix: expose a dryer acquisition/build tool (and disposal through `dryerAuctionSettlement` + `withDryerDisposed`), stamp one `DryerAssetState` with the published profile, include it in NAV/observation, and have the controller require it. Positive regression: buying a dryer sets `state.dryer`, and the controller dries a lot at Night. Negative: without a dryer, the controller idles with `AUTOMATION_NO_DRYER` and no fuel posts.

## Notes

- The controller automation is a real, distinct registration - not a shadow.
- The calibrated band is visible through the constant, though no tool publishes it directly.
