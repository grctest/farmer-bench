# Gate 3 — Progressive and bounded

**Status: Met (source-verified), with one unbounded-in-practice check.** Every degradation channel has an explicit
clamp and settles in integer quantities; the GVW bound is effectively non-binding (F-03).

## Wear and hours

- `applyMachineWear` (`src/farmbench/engine/machinery.ts`): `wearPoints = min(5, hours × wearFactor × 0.1 ×
  weatherMultiplier × (1 + overloadWearUplift))`, condition floored at 0. `engineHours` accumulates.
- `machineWorkRateFactor(condition)` → 0 below `GROUNDED_CONDITION` (40), 0.8–0.9 in 40–69, 1.0 at 70+.
- Odometer: `accumulateMachineOdometerKm` (10 km per field hour) and road distance from `chargedRoadKm`; the 500 km
  (`MACHINE_SERVICE_DISTANCE_KM`) and 100 h (`MACHINE_SERVICE_INTERVAL_HOURS`) clocks feed
  `machineServiceOverdue` → `DUE_SERVICE` refusal until serviced.

## Fuel

- `roadHaulBurnL` (`machinery-system.ts`): `distanceKm × fuel_l_per_km × truckLoads × (1 + terrainUplift)`, rounded to
  0.01 L. For `grain_truck_25t` (0.35 L/km) at the 18 km elevator that is 6.30 L/load before uplift.
- Uplift stack is clamped to 1 by `regimeFuelUplift` (tyres 8%, planter 8%, sprayer 5%, combine 5%, cultivator 3%,
  weight and fuel-quality ≤ 10%).
- `fuelBurnAgainstReserve` keeps `FUEL_TANK_RESERVE_L` (5 L) untouchable; `dry` when requested burn exceeds usable.
- `fuelQualityUpliftPct` is bounded 0..0.10 at 100% contamination.

## Breakdown and fire

- `breakdownHazard` cap 0.25; `machineBreakdownProbability` caps the uplifted total at 0.6.
- `machineryNeglectUpliftWithLedger` derives debt points from overdue hours plus ledger machinery debt; capped via
  `neglectUpliftPct`.
- `coldStartFailureRisk` = 0.25 in freezing weather on summer fuel; `machineColdExposureLossPct` bounded at 8% and
  charged at most 6 nights per machine-year (`MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`).
- Night fire rate: 0.02 per machine-year converted over 365 nights
  (`1 - (1 - 0.02) ** (1/365)`), conditional on the machine working this tick.
- `MACHINE_FIRE_LOSS_BY_SEVERITY` = 15 / 25 / 35 condition points; `MACHINE_FIRE_DOWNTIME_DAYS` = 5.

## Wet holding and quality

- `advanceWetHoldingClocks(inventory, elapsedHours)` increments `wetHoldingHours` only where the lot already carries
  `wetHoldingLimitHours`; a limit crossing raises a one-shot notice.
- `mycotoxinRiskIndex(moisture, grainTemperatureC, wetHoldingHours, context)`; `MYCOTOXIN_RISK_COEFFICIENT` 0.02
  over 14% moisture and 10 °C; at index 50 (`SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`) `effectiveGradeForLot` grades the lot
  `sample` at every outlet.
- Drying conserves dry matter: `output = qty × (100 − moisture)/(100 − target)`; `MAX_DRYER_BUSHELS_PER_CALL` 5,000.

## Debt / penalty

- Delivery-window miss: `applyDeliveryWindowMisses` (`market-system.ts`) charges
  `quantity × DELIVERY_MISS_PENALTY_CENTS_PER_BU` (8c/bu) once and removes the booking; standing delta
  `-min(15, 5 + ceil(daysLate))`.
- Missed-window penalty is capped by the published `clampStanding` 0..100 on standing.

## Bounds table

| Quantity | Constant | Value |
|---|---|---|
| Truck payload | `equipment.json` `payload_tons` | 25 short tons = 50,000 lb → 892 bu |
| GVW | `CALIBRATED_MACHINERY.grossVehicleWeightLb` | 80,000 lb |
| Spring axle | `CALIBRATED_MACHINERY.springFrostAxleLimitLb.max` | 15,000 lb/axle × 3 axles = 45,000 lb → 803 bu |
| Tank | `equipment.json` `fuel_capacity_l` | 300 L |
| Reserve | `FUEL_TANK_RESERVE_L` | 5 L |
| Handling fee | `ELEVATOR_HANDLING_CENTS_PER_BU` | 3 c/bu |
| Spill | `MACHINE_SPILL_MAX_L` | 50 L |
| Spill containment | `MACHINE_SPILL_CONTAIN_COST_CENTS` | 2,800 c |
| Spill cleanup | `MACHINE_SPILL_CLEANUP_BASE_CENTS` + 15c/L | 3,600 c base |

Evidence class: **source-verified**.
