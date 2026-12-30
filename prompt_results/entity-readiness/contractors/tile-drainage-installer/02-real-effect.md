# 02 — What tile installation actually does versus what it only records

**Stage verdict: Partially functional.** The drainage effect is real and persisted (not a booked-cost stub), but it does not run through `applyFieldOperationCompletion` as the prompt models it, and two pieces of the public `install_tile` asset setup are omitted (F-04).

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Immediate tiling installs tile on the named field | `service === 'tiling'` → `contractorTileInstallEffect(next, field.id, acres)` → `installTile(...)`; returns `VALIDATION_ERROR` for already-tiled/frozen instead of charging | source-verified |
| Booked tiling installs tile on the named field | `settleDueContractorBookings` calls `contractorTileInstallEffect` before ledger; if it returns null the booking defers (or forfeits after 3 defers) and does **not** charge | source-verified |
| Durable drainage state persists | `installTile` writes `field.drainage.tileInstalled = true`, `tile = DEFAULT_TILE_SYSTEM`, `waterwayCondition = 1` into `FarmState.fields[]`; state is snapshotted/checked by `assertStateInvariants` | source-verified |
| Soil-water effect is real | `settleFieldWeatherAndSoil` calls `tileDrainageForSoilWater` and `updateSoilWithFlux` every agronomy quarter-tick; the installed coefficient (12 mm/day) drains water above field capacity, emits one `DRAINAGE_NIGHT` notice | source-verified |
| Trafficability effect is real | `drainageTrafficabilityGain` / `tileReopensField` read effective coefficient; open-field work windows consult `trafficabilityGain` | source-verified |
| Hire really performs a `till` operation through `applyFieldOperationCompletion` | **No.** Tiling calls `installTile`, not `applyFieldOperationCompletion`; the recorded `contractorOrder` is a completed `operation: 'till'` work-order marker with `machineId: null`/`operatorId: null` and no `effectData`. `till` custom hire does call `applyFieldOperationCompletion`. | source-verified |
| Charges only when effect applied | Immediate path returns original state on insufficient funds (effect not committed); booking settlement defers/forfeits when `contractorTileInstallEffect` returns null | source-verified |
| Cross-field isolation | `contractorTileInstallEffect` maps only the named field id; no other field, herd or machine is touched | source-verified |
| Drainage can be undone by storm / outlet / maintenance | Night `settleFieldWeatherAndSoil` rolls `stormTileBlowoutProbability` via `blowoutProbabilityForField`, calls `applyTileBlowout`, writes `TILE_BLOWOUT` notice and a `repair_tile` order; `manage_water_ops action:outlet block` calls `setOutletBlocked`; `repair_tile` calls `repairTileBlowout`; `waterwaySedimentLoss*` consumes waterway condition | source-verified |

## End-to-end trace (immediate hire)

1. **Public tool/action:** `hire_contractor` `{ service: 'tiling', fieldId }` (or `field_id`). Schema `service`/`field_id` required alternatives; `acres` optional whole number; `start_day`/`book_only` absent → immediate path.
2. **Registration/availability:** phase `M/A/E`, `available = externalLaborAllowed`; hidden when run config disables external labour.
3. **Validation gates:** `UNKNOWN_FIELD`, `FIELD_IS_ENERGY_SITE`, already-tiled `VALIDATION_ERROR`, frozen-ground `VALIDATION_ERROR` (`field.soil.temperatureC <= 0`), integer acres, `acres ≤ field.acres` then `acres := field.acres` (whole-field pricing).
4. **Capacity gate:** `bookContractor` current week with `crewDays = max(1, ceil(acres/10))`; failure → `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek`.
5. **Engine mutation:** `contractorTileInstallEffect` → `installTile(field.drainage ?? empty, DEFAULT_TILE_SYSTEM)` (no geometry, no `installYearIndex`); `tileInstalled: true`, 12 mm/day coefficient.
6. **Settlement:** `postLedgerEntry` debits `structures` (not `contractor_expense`) and credits `cash` by `Math.round(ratePerAcre × acres)`; `adjustReputation(+2)`; a completed work-order marker is appended; `programsState.funds['hire_contractor_crew:<year>:<week>:tiling'] += crewDays`.
7. **Persistence / invariants:** `fields[].drainage`, `ledger`, `finance.cashCents`, `reputation`, `workOrders`, `workOrderIdSequence`, `programsState.funds`; `assertDrainageState` bounds fractions and validates tile design; `assertScheduledItems` validates any booking.
8. **Observation/alert:** result data returns `effect: 'tile_installed'`, `tileInstalled`, `tileWaterloggingRelief`, `fuelCents: 0`, `wearHours: 0`, `machineId: null`; field observation carries `tileInstalled`, `tileBlowout`, `tileBlowoutDetail`, `outletBlocked`, `outletControl`; alerts expose `TILE_BLOWOUT` with `repair_tile`.
9. **Ledger/NAV:** cash decreases by `ratePerAcre × acres`; NAV `structures` increases by `fieldTileValueCents = tile.installCostCentsPerAcre × acres × condition × effective/design` (95,000¢/acre basis) — see F-01.
10. **Exact symbols:** `hireContractorToolEntry.invoke`, `contractorTileInstallEffect`, `installTile`, `DEFAULT_TILE_SYSTEM`, `contractorTileWaterloggingRelief`, `tileDrainageForSoilWater`, `drainageTrafficabilityGain`, `tileReopensField`, `stormTileBlowoutProbability`, `blowoutProbabilityForField`, `applyTileBlowout`, `repairTileBlowout`, `setOutletBlocked`, `fieldTileValueCents`.

## End-to-end trace (booked hire)

1. `hire_contractor` with `start_day` (future 1..365) or `book_only: true` + `start_day`; validates window, overlap, horizon, cancellation rate, capacity in every week the window spans; `bookContractor`; persists `ContractorBooking` scheduled item with `kind: 'contractor_booking'`, `effectKind: 'field_effect'`, `amountCents` locked cost, `productId: 'tiling'`, `quantity: crewDays`, `contractorSpec {service, fieldId, weekIndex, crewDays, acres, startDay, endDay, ratePerAcreCents}`. No cash moves yet.
2. At Night on `dueDay`, `settleDueContractorBookings` finds it, re-checks cash, calls `contractorTileInstallEffect`, installs tile, debits `structures`/credits `cash`, removes the scheduled row, `adjustReputation(+2)`, emits `CONTRACTOR_BOOKING_SETTLED`.
3. If frozen/already tiled, the row is deferred by one day up to 3 times, then forfeited (25%, −3) without any tile effect or charge.
4. After settlement, the nightly agronomy pass drains soil water with the new coefficient; a storm can blow out the tile and queue `repair_tile`.

## Gaps in this stage

- **F-01 (High):** the charge and the capitalised tile basis do not reconcile (12,000–30,000¢/acre paid vs 95,000¢/acre NAV asset).
- **F-04 (Medium):** `contractorTileInstallEffect` passes no derived geometry and no `installYearIndex`; starting fields have no drainage record, so contractor tile gets `wetSpotFraction = 0`, `waterwayFraction = 0` and no age term. Public `install_tile` derives geometry from `derivedDrainageGeometry` and stamps `installYearIndex`.
- **F-11 (Low):** the tiling path does not call `applyFieldOperationCompletion`; the synthetic `operation: 'till'` completion order is a recording device with no `effectData`/booking link. The intended `till` effect does occur for the separate `till` service, not for `tiling`.
