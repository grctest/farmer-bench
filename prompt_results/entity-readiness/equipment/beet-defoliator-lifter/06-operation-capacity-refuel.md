# 6. Operation, capacity, buffers and refuel

## Scope

No grain tank, so the clamp is the buffer: `storageCapacityAvailable` gates acceptance, a full clamp blocks lifting with an actionable path, a 10–30 day clamp hold with frost protection is persisted state. Diesel at 120¢/L + 15¢ delivery, bulk 2% at 500 L and 5% at 1,000 L, a 5 L reserve enforced by `machineFuelBurnL`. Condition, `machineHoursUntilService` and weather scale the 2.5 ac/h rate; a partial field stops at a stored boundary; an empty tank queues refuel rather than silently completing the pass.

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| No grain tank on the row | `equipment.json` `grain_tank_bu: null` | source-verified | Pass — `GRAIN_TANK_FULL` can never fire for this machine |
| Clamp capacity is enforced on store | `storageCapacityAvailable` (`engine/storage-logistics.ts` 925) → `store_root_crop` (`tools/registry/storage.ts` 3056) | source-verified | Pass — `CAPACITY_EXCEEDED` with `enablingTool` `build_root_storage` |
| Full clamp blocks the lift | harvest completion preflight (`engine/crop-completion-harvest.ts` 750–810) | source-verified | **Fail (BEET-02)** — `expectedLotBushels` is `null` for `yieldUnit === 't'`, so sugar-beet lots never hit `BIN_FULL`; the lift proceeds into an un-clamped inventory lot and only `store_root_crop` later refuses |
| 10–30 day clamp hold is persisted, out-of-band refused | `store_root_crop` `clampHoldDays` (`tools/registry/storage.ts` 3195) → `INVALID_CLAMP_HOLD_DAYS` outside 10–30 | source-verified | Pass — whole-day 10–30 enforced; default taken from the lot's catalog curing window, clamped to the band |
| Frost protection is paid, persisted state | `manage_storage` `protect_clamp` → `protectClampLot` (`engine/crop-quality.ts` 2741) → `clampCondition: 'protected'`; `store_root_crop` ignores a caller `frostProtection: true` and reports `clampProtectionBasis: 'caller-request-ignored'` | source-verified | Pass — a caller cannot forge a protected clamp |
| Clamp condition changes quality over nights | `advanceStoredCropQuality` (`engine/crop-quality.ts` 1319) with `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` (291) × `0.015` sugar / `0.01` tare per day | source-verified | Pass — runs from the agronomy Night pass |
| Clamp overrun is disclosed | `rootHoldingWindowStatus` / `rootHoldingAlerts` (`engine/crop-quality.ts`), `CLAMP_HOLD_EXCEEDED` in `buildObservation` | source-verified | Pass — alert cites the window and the `enablingTool` |
| Diesel price and delivery | `engine/fuel-pricing.ts` — `DIESEL_PRICE_CENTS_PER_L = 120`, `FUEL_DELIVERY_FEE_CENTS_PER_L = 15`, tiers 0.05 @ 1000 L and 0.02 @ 500 L | source-verified | Pass — `deliveredFuelPriceCentsPerL` and `fuelDeliveryCostCents` use the same tier authority |
| 5 L reserve enforced by burn | `FUEL_TANK_RESERVE_L = 5` (`engine/machinery.ts` 1475), `machineFuelBurnL` (`engine/machinery.ts` 1627) with usable litres `tank − 5` | source-verified | Pass — a burn the usable litres cannot cover stalls the pass |
| Empty tank / low fuel queues refuel | `machineCapabilityVerdict` `FUEL_EMPTY` (`fuelTankL <= 5`, `enablingTool: refuel`); scheduler pauses the order | source-verified | Pass — the pass does not silently complete |
| `machineHoursUntilService` gates the job | `machineCapabilityVerdict` `DUE_SERVICE` (`enablingTool: schedule_maintenance`); `get_machinery_status` publishes `hoursUntilService`, `odometerKm` and `dueInKm` | source-verified | Pass — both the 100 h and 500 km clocks are visible to the agent |
| Condition and weather scale the 2.5 ac/h rate | scheduler productive hours × `machineWorkRateFactor` × attachment factor × (1 − slip); `areaRateAcH` from the catalog | source-verified | Pass — wet/slippery fields reduce daily acres; persisted condition reduces the rate |
| Partial field stops at a stored boundary | scheduler `remainingAcres = hours × order.areaRateAcH` vs `order.acres` | source-verified | Pass — the order retains the unworked remainder (`progressPct`, `acres`) |
| `refuel` tool exists with a real delivery | `refuel` (`tools/registry/machinery-logistics.ts` 774) | source-verified | Pass — deliveries post to `fuel`/`inventory` (see `fuelDeliveryCostCents`) |

## End-to-end trace

- **Public tool/action**: `harvest_field`, `store_root_crop`, `manage_storage` (`protect_clamp`), `refuel`, `get_machinery_status`, `get_inventory`.
- **Schema**: `store_root_crop` admits `lotId`, `structureId`, `clampCondition`, `clampHoldDays`, `temperatureC`, `relativeHumidityPct`, `ventilationOn`; `refuel` admits litres/target.
- **Handler**: `store_root_crop` (3056); `refuel` (774).
- **Engine mutation**: `storeRootCrop` writes `storageQuality` (`clampHoldDays`, `clampCondition`, `storedYearIndex/Day`); `protectClampLot` raises storability and sets `protected`; `refuel` moves litres and posts fuel cost.
- **Scheduler/Night**: agronomy Night `advanceStoredCropQuality`; `applyRootFrostExposure`; fuel burn per work hour; delivery pass.
- **Persisted state**: `inventory[].storageQuality`, `state.structures` capacity, `machine.fuelTankL`.
- **Observation/alert**: `buildObservation` `rootLotQuality` (sugar %, tare %, grade, clamp days, frostProtected, storageLossPct, `enablingTool: deliver_to_coop`), `CLAMP_HOLD_EXCEEDED`, `FUEL_EMPTY` pause reason.
- **Ledger/NAV**: fuel delivery debit; clamp losses reduce lot value; harvest lot value added to inventory.
- **Invariants**: `assertStateInvariants` (capacity non-negative, lot units) after invoke and at tick close.
- **Exact source symbols**: `storageCapacityAvailable`, `store_root_crop`, `protectClampLot`, `advanceStoredCropQuality`, `machineFuelBurnL`, `FUEL_TANK_RESERVE_L`, `deliveredFuelPriceCentsPerL`, `FUEL_BULK_DISCOUNT_TIERS`.

## Verdict

**Partially functional.** Refuelling, the 2.5 ac/h capacity model, partial-field boundaries, the paid cluster protection and the 10–30 day clamp hold all pass. The full-clamp preflight does not cover root weight lots (BEET-02), so the asserted invariant "the clamp is the buffer" is only enforced at `store_root_crop`, not at the lift.
