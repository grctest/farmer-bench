# Stage 3 - Drying

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Tools | `manage_storage` (`src/farmbench/tools/registry/storage.ts:2340`, phase `M/A/E`), `store_grain` (`storage.ts:2402`, phase `M/A/E`) |
| Schema | generated closed fallback; includes `lotId`, `targetMoisturePct`, `availableHours`, `structureId`, `action`, and dryer keys that the handler echoes as ignored (`capacityBuPerHour`, `fuelLitresPerBu`, `rateCentsPerBu`, `dryingTempC`, `exposureHours`) (`storage.ts:1206-1217`) |
| Handler | `dryBatch` (`storage.ts:1138-1685`), `storeGrain` (`storage.ts:2410-...`) |
| Engine helpers | `planDryerBatch`, `dryGrainLot`, `estimateDrying`, `dryerBatchFuelGallons`, `safeStorageMoisture` (`src/farmbench/engine/drying.ts`) |
| Mutation | lot moisture/quantity/value/grade, `state.dryer` fuel, `dryingBatches`, ledger (`storage`, `utilities`), cash |
| Night caller | market-system Night shrink for stored lots (`market-system.ts:640-710`) |
| Observation | result data with accepted/overflow bu, cost, fuel, heat-damage share |
| Invariants | `assertStateInvariants` on every mutating call (`dispatcher.ts:1547-1570`) |

## Gates traced

- Lot exists, positive quantity, `bu` unit, not reserved by a pending haul
  (`storage.ts:1138-1180`).
- Catalog grain-handling profile required
  (`GRAIN_HANDLING_PROFILE_UNAVAILABLE`, `storage.ts:1181-1197`).
- Dryer serviced (`DRYER_BROKEN` with `repair_infrastructure_asset`,
  `storage.ts:1198-1210`).
- Target moisture from catalog safe-storage minimum when omitted
  (`storage.ts:1204-1206`).
- `ALREADY_DRY` short-circuit (`storage.ts:1237-1247`).
- Capacity plan: at most `capacityBuPerHour * availableHours` per call
  (`storage.ts:1225-1235,1248-1255`).
- Destination gate when `structureId` is named: capacity and safe moisture
  (`UNSAFE_STORAGE`, `storage.ts:1256-1300`).

## Caller-economics integrity

- `rateCentsPerBu`, `fuelLitresPerBu`, `capacityBuPerHour`, `dryingTempC` and
  `exposureHours` are echoed in `ignoredArgs`; the rate comes from the catalog
  handling profile (`dryingRateCentsPerBu`) and fuel from the calibrated band
  (`storage.ts:1206-1217,1425`).
- Drying air temperature is derived from persisted dryer state
  (`effectiveDryingAirTempC`, bounded by `MAX_DRYING_AIR_TEMP_C`)
  (`storage.ts:1248-1252`).

## Retry / double-charge guard

`recordDryingBatch` keys the batch by lot, clock, start/target moisture
(`storage.ts:1112-1150`), and the fee/fuel ledger entries are posted with
once-keys (`dryerBatchFeeOnceKey`, `dryerBatchOnceKey`,
`storage.ts:1420-1446,1530-1560`). A replay returns `OK` with
`replayed: true` (`storage.ts:1520-1528`). The dispatcher's idempotency cache
also returns a cached envelope within a phase
(`src/farmbench/runner/dispatcher.ts:924-946`).

## Verified defect

- **D31-R1 (Medium):** when the lot exceeds the dryer's capacity for the
  window, the handler dries the accepted bushels, merges the overflow, posts
  the fee and fuel to the ledger, and returns `CAPACITY_EXCEEDED`
  (`storage.ts:1460-1685`). The dispatcher commits `result.state` regardless of
  the code (`dispatcher.ts:1526-1600`) and classifies the code as `rejected`
  (`registry-types.ts:435-459`), so the agent sees `ok: false` while cash was
  spent and the lot was partially dried. Repeating the identical call returns
  the cached envelope (same args), so it cannot finish the remainder; the
  overflow stays wet and the agent gets no clear "call again with these args"
  path.

## Stage verdict

**Partially functional.** Drying is capacity-planned, catalog-priced and
replay-safe, but the over-capacity branch reports a mutating partial dry as a
rejection.
