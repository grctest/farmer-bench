# Stage 3 — Drying

Goal: `manage_storage` (`M/A/E`, `estimate`/`dry`/`dry_batch`) and `store_grain` (`M/A/E`); trace batch capacity, accepted/overflow bushels, target moisture, fuel/cost, heat damage, grade and ledger; verify caller throughput/fuel/rate cannot fabricate cheaper/larger drying, partial results are not reported as full success, and retries cannot dry/charge the same bushels twice.

Evidence basis: `source-verified`. seed: not run; rulesetId: `realism_v1`; opening: default `buildStartingState`; horizon: 365 days.

## Public surface

| Tool | Order / domain | Phase | Registration symbol |
|---|---|---|---|
| `manage_storage` | 25 / `storage` | `M/A/E` | `src/farmbench/tools/registry/storage.ts#storageToolEntries` |
| `store_grain` | 26 / `storage` | `M/A/E` | `src/farmbench/tools/registry/storage.ts#storageToolEntries` |

`MANAGE_STORAGE_ACTIONS` in `storage.ts` is the single action list shared by the description and the `VALIDATION_ERROR` reply: `estimate, prep_bin, enter_bin, dry, dry_batch, aerate, move, set_drying_temp, refuel_dryer, hold_flowers, protect_clamp, bait, bin_prep_status, clean_bin, assign_bin_observer`. The generated schema is derived from `src/farmbench/tools/input-schema-fallbacks.json` (`tools.manage_storage`), which includes `targetMoisturePct`, `availableHours`, `lotId`/`lot_id`, `structureId`, `cropId`, `moisturePct`, `bushels`, `airflowHours`, `temperatureC`, `airTemperatureC`, `relativeHumidityPct`, and the caller keys that are echoed as ignored.

## Gate evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass — one `manage_storage`, one `store_grain`; schemas admit all handler args (V31-04 refuted) | `storageToolEntries`; `input-schema-fallbacks.json` |
| Reachable | Pass — no domain prerequisite; a produced bushel lot is enough for dry/dry_batch/aerate | `availableToolsForState`; `dryBatch` lot lookup |
| Executed — estimate | Pass — `estimateStorage` → `estimateDrying`, sets `UNSAFE_STORAGE` when bin capacity or moisture band fails, refuses non-grain profiles | `storage.ts#estimateStorage` |
| Executed — dry_batch | Pass — idempotent batch record, capacity plan, partial path, fuel and fee ledger | `storage.ts#dryBatch`; `drying.ts#planDryerBatch` |
| Executed — store_grain | Pass — bin capacity, failed-structure guard, oilseed lb→bu conversion, storage-quality record | `storage.ts` `store_grain` |
| Effective — capacity | Pass — `MAX_DRYER_BUSHELS_PER_CALL = 500 × 10`; oversized `availableHours` is clamped and `availableHours` echoed | `src/farmbench/engine/drying.ts#planDryerBatch`; `#MAX_DRYER_BUSHELS_PER_CALL` |
| Effective — caller economics | Pass — `capacityBuPerHour`, `fuelLitresPerBu`, `rateCentsPerBu`, `dryingTempC`, `exposureHours` are in `ignoredDryerArgs`; rate comes from `dryingRateCentsPerBu(cropHandlingProfile)`; air temp from `effectiveDryingAirTempC(persistedDryer)` | `dryBatch`; `effectiveDryingAirTempC`; `setDryingAirTempC` |
| Effective — partial capacity | Pass and honest — returns `CAPACITY_EXCEEDED` with `acceptedBu`, `overflowBu`, `driedAcceptedBu`, `mergedQuantityBu`; overflow stays wet and its moisture/loss share is blended | `dryBatch` partial branch; `mergedMoisturePct`, `mergedQuality`, `mergedWetClock` |
| Effective — fuel | Pass — `dryerBatchFuelGallons = bushels × points × calibrated rate`; `dryerFuelCostCents` converts to litres at `DRYER_LITRES_PER_GALLON`; `NO_DRYER_FUEL` names `refuel_dryer` with a suggested amount | `drying.ts#dryerBatchFuelGallons`; `#dryerFuelCostCents`; `dryBatch` |
| Effective — fee | **FAIL (High, DD-01)** — `estimateDrying` charges `wetBushels × rateCentsPerBu` with `rateCentsPerBu` taken from the catalog's per-bu-**per-point** field. A 10-point dry costs the same as a 1-point dry. The elevator path (`wetLotSettlementAdjustment`) multiplies the same catalog rate by points, so the two disagree by the point count | `src/farmbench/tools/registry/storage.ts#dryingRateCentsPerBu`; `src/farmbench/engine/drying.ts#dryingCostCents`; `#estimateDrying`; `src/farmbench/engine/market-sale-paths.ts#wetLotSettlementAdjustment` |
| Effective — heat damage | Pass — `planDryerBatch({dryingTempC, cropId})` returns `heatDamageShare`/`maxDryingAirTempC`; dry bean ceiling 35 °C; over-temperature applies one bounded share, grade `heat_damaged`, value haircut | `drying.ts#cropHeatDamageShare`; `#maxDryingAirTempCForCrop`; `dryBatch` |
| Effective — grade | Pass — `grainGradeAfterDrying` reseeds grade from the target moisture; dry-bean heat re-dock carried once | `drying.ts#grainGradeAfterDrying`; `dryGrainLot` |
| Idempotency | Pass — `dryerBatchOnceKey(batchId)` / `dryerBatchFeeOnceKey(batchId)`; a replay returns `OK { replayed: true }` without state change; the batch id includes tick and moisture; a re-dry at target hits `ALREADY_DRY` | `drying.ts#dryerBatchOnceKey`; `#dryingBatchId`; `dryBatch` |
| Duplicate ids | Pass — `assertDryingBatchState` (called from `assertStateInvariants`) rejects duplicate batch ids, live batches naming a missing lot, out-of-bounds moisture and bad status | `drying.ts#assertDryingBatchState`; `src/farmbench/engine/state/invariants.ts` |
| Observable | Pass — batch result carries `batchId`, `requestedBu`, `acceptedBu`, `overflowBu`, `dryingHours`, `fuelGallons`, `fuelCostCents`, `heatDamageShare`, `dryingTempC`, `maxDryingAirTempC`, `ignoredArgs`; batch queue readable | `dryBatch` return data; `dryingBatchQueueOf` |
| Settled | Pass — cost posts `storage` debit / `cash` credit once; fuel posts `dryerFuelLedgerLines` once; `cashCents` re-derived from the ledger | `dryBatch`; `postOnceKeyedLedgerEntry`; `accountBalanceCents` |
| Durable | Pass — lot quantity/value/moisture/grade, `dryingBatches`, `dryer.fuelGallonsAvailable`, `storageQuality` persisted | `dryBatch` state map |

## Complete trace

1. `manage_storage` handler (`storageToolEntries`, order 25) → `action === 'dry' || 'dry_batch'` → `dryBatch(state, input, action, context)`.
2. Lot lookup + `haulReservedQuantity` guard (cannot dry bushels promised to a pending haul) + unit gate (bu only).
3. Handling profile lookup (`grainHandling.profiles`) — refuses `GRAIN_HANDLING_PROFILE_UNAVAILABLE`.
4. `dryerIsServiced(state.dryer)` — refuses `DRYER_BROKEN`.
5. `targetMoisturePct` = supplied (0–100) else `safe_storage_moisture_pct.min`; `rateCentsPerBu = dryingRateCentsPerBu(profile)`.
6. `resolveDryer(state)` + `availableHours` (default 10) → `planDryerBatch(...)` → `acceptedBu`, `overflowBu`, `dryingHours`, heat share.
7. Full path: `dryGrainLot` → dry-matter-preserving `outputQuantityBu = qty × (100−m)/(100−t)`, round to integer, `valueCents = pre-dry unit price × new qty`, `grainGradeAfterDrying`, wet clock cleared via `clearWetClockIfDry`, aeration equilibrium dropped, storage aging clock reset to today.
8. Partial path: dry the accepted slice, blend the average moisture, keep the overflow's storage loss share, retain the wet clock when the blend is still above the safe ceiling, return `CAPACITY_EXCEEDED`.
9. Record batch (`recordFinishedDryingBatch`), then ledger once keys (`storage`/`cash`, fuel lines), `dryer.fuelGallonsAvailable` decremented, response assembled.
10. `store_grain`: profile + unit + capacity checks, `storageQualityAtBinEntry` stamps `storedYearIndex`/`storedDay`/handling class and retains the wet clock; `STRUCTURE_FAILED` names `repair_infrastructure_asset`; capacity refusal names `store_grain`/`build_structure`.

## Stage verdict

**Partially functional** (source-verified). Capacity, partial-capacity honesty, heat damage, idempotency and ledger posting are sound. The per-point drying fee is applied per bushel, which materially under-charges on-farm drying and contradicts the elevator path (DD-01, High).
