# Stage 6: Operation, capacity, buffers and refuel

**Stage verdict: Fully functional.** Evidence class: **source-verified**. Persona seed `mulcher-audit-seed-1`; no dispatcher probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `refuel`/`order_fuel` and work-order tools registered, closed schemas |
| Reachable | PASS | `FUEL_REQUIRED`/`FUEL_EMPTY` gates with `refuel` enabling tool |
| Executed | PASS | Night pass draws fuel before wear; dry tank pauses order |
| Effective | PASS | 8 ac/h × rate × condition/weather/quality drives hours and litres |
| Observable and recoverable | PASS | `lowFuelReserveObservation`, `FUEL_RESERVE_LOW` notices |
| Settled and durable | PASS | integer litres/cents, once-keyed ledger posts |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **No seed/grain buffer:** the mulcher's only consumable is diesel; there is no seed or grain tank on the catalog row (`grain_tank_bu:null`).
- **Pricing:** `dieselQuoteCentsPerL` (machinery.ts line 1424) uses catalog base with 120¢/L fallback (`DIESEL_PRICE_CENTS_PER_L`), supply shocks and macro coupling. `src/farmbench/engine/fuel-pricing.ts`: `FUEL_DELIVERY_FEE_CENTS_PER_L=15` (line 24), `FUEL_BULK_DISCOUNT_TIERS` 5% at ≥1000 L and 2% at ≥500 L (lines 16–19), `fuelDeliveryCostCents`.
- **Reserve:** `FUEL_TANK_RESERVE_L=5` (line 1400); `fuelBurnAgainstReserve` consumes only litres above the floor and flags `dry`/`lowReserve` (lines 1493–1513); `lowFuelReserveObservation` publishes `usableL`/`alertCode`.
- **Burn:** `machineFuelBurnL(hours, rateLPerHour, calibrationUplift, terrainUplift, qualityUplift)` (lines 1552–1583) rounds to 0.01 L; `regimeFuelUplift`+`terrainFuelUplift`+`fuelQualityUpliftPct` fold in; Night pass computes `burnL` for the power unit only (machinery-system.ts lines 380–409).
- **Dry tank:** Night pass draws fuel before wear (lines 410–420) and a dry draw skips wear/engine-hour accrual while pausing the order (lines 511–517); `machine-capability.ts` refuses `FUEL_EMPTY`/`FUEL_REQUIRED` with enabling tool `refuel`.
- **Capacity/rate:** `machineWorkRateFactor(condition)` scales the 8 ac/h rate; hours are derived by `machinePhysicsForOrder` from geometry/capacity, not a caller estimate; `machineHoursUntilService` counts down truthfully.
- **Partial fields:** orders carry `progressPct`/acres and stop at a stored boundary; zone commits compose proportionally for `mulch`.
- **Evidence class:** source-verified.

## Entity-specific checks

- 120¢/L + 15¢ delivery, bulk 2%/5% at 500/1000 L and the 5 L reserve are enforced before work starts.
- Condition/weather/calibration drive burn and engine-hour accrual; partial fields stop at a stored boundary.
- An empty tank queues refuel (`FUEL_EMPTY`/`FUEL_REQUIRED`, enabling tool `refuel`) instead of silently completing termination.

## Findings

- No stage-specific finding.

Back to the [pack index](README.md).
