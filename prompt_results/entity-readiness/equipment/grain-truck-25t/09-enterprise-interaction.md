# 9. Interaction with storage/handling and the enterprise it serves

## Scope

The truck is the link between field, bin and elevator. Verify `storageCapacityAvailable`
gates an over-full bin and `loadGrainHandlingCatalog` resolves the elevator, wet holding and
`safeStorageMoisture` apply on arrival, a 500 bu/h dryer at 0.02 gal/bu/point with heat
damage only above 60 °C reaches persisted lot quality, a failed bin/silo adds 0.25 spoilage,
and `hire_contractor` hauling is a genuine fallback when the truck is out of service.

## Evidence matrix

| Stage gate | Public tool / symbol | Exact source | Handler | State mutation | Observation | Evidence |
|---|---|---|---|---|---|---|
| Bin capacity | `storage-logistics.ts#storageCapacityAvailable` | `max(0, capacity − used)` | `unload_grain`, `store_grain`, `manage_storage` | — | `TANK_CAPACITY`/`STORAGE_FULL` with `availableBu` | source-verified |
| Grain profiles | `catalog/grain-handling.ts#loadGrainHandlingCatalog` | crop moisture/handling profiles (no elevator table) | catalog loader | — | — | source-verified (prompt-mismatch) |
| Receiving elevator | `tools/registry/logistics.ts#unifiedReceivingQueue`, `receivingCapacityBu` | `src/farmbench/catalog/data/grain-handling/receiving.json` | `haul_load`, `settle_elevator` | — | `SLOT_FULL`, `DELIVERY_DEFERRED` | source-verified |
| Safe storage | `drying.ts#safeStorageMoisture` | profile `safe_storage_moisture_pct` | `store_grain`/`manage_storage` | persists `storedDay`/moisture | `UNSAFE_STORAGE` | source-verified |
| Wet holding | `storage-logistics.ts#advanceWetHoldingClocks` | `short_term_holding_hours` | Night | wet-holding hours + spoilage | — | source-verified |
| Dryer rate/fuel | `drying.ts#PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR = 500`, `DRYER_FUEL_GALLONS_PER_BU_PER_POINT ≈ 0.02` | `planDryerBatch`, `dryerBatchFuelGallons` | `dry_batch`/Night controller | `storedMoisturePct`, `dryingBatches` | `MAX_DRYER_BUSHELS_PER_CALL` = 5000 | source-verified |
| Heat damage | `drying.ts#MAX_DRYING_AIR_TEMP_C = 60`, `cropHeatDamageShare` | above 60 °C only | `dry_batch` | persisted `heatDamageShare` | lot quality | source-verified |
| Failed bin/silo | `infrastructure-assets.ts#FAILED_BIN_SPOILAGE_STEP = 0.25` | per failed asset, capped 2× | Night shrink | spoilage applied | — | source-verified |
| Contractor haul fallback | `hire_contractor` (`hire-contractor.ts`) | `hauling`/`trucking` are `recorded_only` | handler | books crew-days, locks cost | moves no grain | source-verified (finding F-GT-06) |

## Trace

- `storageCapacityAvailable(used, capacity)` is the single gate; `unload_grain` and
  `manage_storage` compare the requested amount to `availableBu` and refuse `TANK_CAPACITY`
  with the free capacity. `store_grain` applies `safeStorageMoisture` and persists the storage
  day/moisture.
- `loadGrainHandlingCatalog` loads the crop handling profiles (`catalog/data/grain-handling.json`);
  it does **not** resolve receiving elevators — that is the `receiving.json` table consumed by
  `unifiedReceivingQueue`. The prompt's wording conflates the two; the elevator path is live
  through `logistics.ts`.
- The dryer is 500 bu/h (5,000 bu/call cap) at the calibrated ~0.02 gal/bu/point;
  heat damage is applied only above the 60 °C ceiling and persisted onto the lot.
- A failed grain bin/silo adds 0.25 to the spoilage multiplier per asset (capped at 2×).
- `hire_contractor` for `hauling`/`trucking` is explicitly `recorded_only`: it books crew-days,
  posts one locked cost and does not move grain. There is therefore no grain-moving fallback
  when the owned truck is out of service (finding F-GT-06).

## Status

- Evidence: `source-verified`; runtime not probed.
- Outcome: **Partially functional**. Storage, drying and spoilage are wired; contractor
  hauling is not a working fallback.
- Findings: F-GT-06 (recorded-only contractor haul).
- Reference note: the prompt's claim that `loadGrainHandlingCatalog` resolves the elevator is
  inaccurate (Low, documentation-only; no source change requested).

