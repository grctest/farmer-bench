# Gate 3 - Progressive and bounded

Run identity: seed 1, standard (`realism_v1`), full observability, baseline,
standard difficulty, pragmatist, 365 days. Opening scenario `standard`. No runtime probe.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | repeated `haul_load`; hold a wet lot; overload attempt; `refuel`; `calibrate_equipment kind=tyres` |
| Registration/availability predicate | phase `M/A/E`; calibration applicable kinds for a truck are only `tyres` (`src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine`) |
| Handler | `src/farmbench/tools/registry/logistics.ts#haul_load`; `.../machinery-logistics.ts#calibrateToolEntry` |
| Engine mutation | `src/farmbench/engine/machinery-system.ts#roadHaulBurnL` (tank draw via `fuelBurnAgainstReserve`), `src/farmbench/engine/machinery.ts#applyMachineWear` (cap 5 points/pass), `#breakdownHazard` (cap 0.25, uplifted total cap 0.6), `src/farmbench/engine/market-system.ts` Night wet-holding/shrink, `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`, `#grainQualityDecayBu`, `#siloHeatingRisk` |
| Scheduler/Night caller | `src/farmbench/engine/machinery-system.ts#createMachinerySystem`; `src/farmbench/engine/market-system.ts` Night pass |
| Persisted state | condition, engineHours, odometerKm, fuelTankL, wetHoldingHours, storageLossPct, grade, co-storage risk stamps |
| Observation/alert | `FUEL_RESERVE_LOW`, `WET_HOLDING_LIMIT`, `SILO_HEATING`, `MACHINE_GROUNDED`, `CALIBRATION_STATUS` |
| Recovery action | `refuel`, `repair_machine`, `schedule_maintenance`, `manage_storage dry_batch`/bait, `calibrate_equipment` |
| Buyer/disposal gate | grade after aging/mixing feeds `effectiveGradeForLot` at every outlet |
| Ledger/NAV settlement | fuel cost per progressed order (`postWorkOrderCosts`), repair once-keyed, storage shrink reduces lot value |
| Exact source symbol | `src/farmbench/engine/machinery-system.ts#roadHaulBurnL`, `#chargedRoadKm`; `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`; `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` |
| Evidence class | source-verified |

## Bounds that hold

- Payload bushels are `Math.floor((payloadTons * 2000) / 56)`; axle pounds are
  integers (`Math.ceil(loadLb / 3)`); wet-holding hours are integer-phase
  increments; mycotoxin risk is clamped to 0..100 and grades `sample` at 50
  (`SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`); wear is capped at 5 points per pass;
  breakdown probability is capped at 0.6; the fuel tank never draws below the
  5 L reserve; the spill record is capped at 50 L (unreachable).
- Repeated hauls progressively wear the truck, burn fuel, advance the odometer,
  accumulate wet-holding hours and can drive the lot to `sample` grade. Delayed
  wet grain gets more mycotoxin risk monotonically with hours, warmth and moisture.
- Overload does **not** accelerate wear: an overload is refused before the order
  exists, so the "overload accelerates wear" chain is refuted for the truck -
  there is no accepted overloaded trip to wear it out.

## Bounds that do not hold (finding F-05-03)

The haul's progressed distance is field geometry, not road distance
(`src/farmbench/engine/physics.ts#planOperation` called from
`planOperationCapacity`/`planForZoneRequest`). Consequences, all source-verified:

- Fuel burn = `chargedRoadKm(order) * 0.35 L/km * truckLoads` where
  `chargedRoadKm` is the field-plan distance progressed. A 40-acre opening field
  (200 m x 809 m, default 6 m width) plans ~28.2 km per pass; the road haul is
  18 km one way. A 10-acre field plans ~7.5 km; a 100-acre field ~69 km.
- Order duration = `plan.timeHours` from acres / (6 m * 6 kph * 0.8), so one truck
  load takes ~5.6 field hours on the opening field regardless of bushels moved.
- Odometer = `lastProgressHours * 10 km/h` for every machine
  (`src/farmbench/engine/machinery-system.ts#applyMachineOdometer`), so the
  500-km service clock is driven by field hours, not the km actually driven.
- `roadHaulBurnL` ignores the calibration/fuel-quality/weight uplift that the
  hours-based burn applies, so overdue truck tyres, contaminated fuel and ballast
  do not change road-haul burn (`calibration.ts#tyreFuelUpliftPct` has no caller at
  all; `machinery.ts#stampMachineFuelQuality` has no caller) (F-05-08).

## Verdict

**Partially functional.** Degradation is monotone and clamped for wet holding,
quality, wear and breakdown, but the road-haul distance/time basis is not the haul
route, so fuel, duration, odometer and wear are not proportional to the load or
the trip actually made.
