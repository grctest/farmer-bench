# Gate 1 — Triggerable and reachable

**Status: Partially met (source-verified).** The load gate, truck-slot, booking, breakdown, fire, weather and quality
paths are reachable from public tools. The haul-path grain spill and trailer-bed contamination paths are **not**
reachable in a standard run, and the GVW and CDL refusals cannot fire with the shipped truck catalog and
destination distances.

## Coverage of the required trigger families (both trucks)

| Trigger | Public tool / action | Handler | Engine gate | Reachable? |
|---|---|---|---|---|
| Payload overload | `haul_load` | `logisticsToolEntries` → `haulLoadGate` (`src/farmbench/engine/crop-haul.ts`) | `PAYLOAD_EXCEEDED`, 25 short tons → 892 bu | Yes |
| Spring-frost axle limit | `haul_load`, `activate_work_order`, scheduler tick | `haulLoadGate`, `haulComplianceVerdict` (`src/farmbench/engine/scheduler/index.ts`), `axleLimitLb` (`calibrated-livestock.ts`) | `SPRING_FROST_AXLE_LIMIT` / `AXLE_FROST_LIMIT`; 15,000 lb/axle × 3 axles → 803 bu | Yes, only for crop-year days mapping to calendar Feb–Apr (days 337–365, 1–31, 32–61) |
| GVW breach | same | `haulLoadGate` (`GVW_BREACH`), `haulComplianceVerdict` (`GVW_BREACH`) | 80,000 lb against `bushels × 56` only | **No** — see F-03 (load 50,000 lb max < 80,000 lb; no tare) |
| CDL / road-distance | `activate_work_order`, scheduler `operatorQualifiedForOperation` | `cdlGateForHaul` (`task-assignments.ts`), `FARM_CDL_EXEMPT_MILES` | 150 air miles vs `haulDistanceKmForDest` | **No** — see F-04 (max destination 42 km ≈ 26 mi) |
| Missing delivery booking | `haul_load` | booking check before work-order creation | `SLOT_REQUIRED` | Yes |
| Wrong / non-haul truck | `haul_load`, `activate_work_order`, scheduler dispatch | `haulLoadGate` `NO_CAPABLE_EQUIPMENT`; `machineCapabilityVerdict` per-machine capability check | refuses a combine/tractor bound to a haul order | Yes |
| Double-booked truck | `activate_work_order`, scheduler | `truckDoubleBookingRefusal` (`scheduler/capacity.ts`) | `TRUCK_DOUBLE_BOOKING_CODE` = `TRUCK_ALREADY_BOUND` | Yes |
| Breakdown | Night machinery pass | `rollBreakdown` → `breakdownHazard` + `machineryNeglectUpliftWithLedger` (`machinery-system.ts`) | `applyMachineWear`, `outOfService`, `readyTick` | Yes |
| Fire | Night pass; catalog event | `rollMachineFireIgnition` → `applyMachineFireDamage` → `settleMachineFireLoss`; cleanup via `settleMachineFireCleanup` / `settleMachineFireCleanupsAtNight` | `MACHINE_NIGHT_FIRE_ANNUAL_PROBABILITY` 0.02 | Yes |
| Machine spill (fuel/hydraulic/implement break) | Night breakdown synthetic release | `recordMachineSpill` (`machinery-system.ts` call site, `machinery.ts` definition) → Night `settleMachineSpills` | containment 2,800c; cleanup 3,600c + 15c/L | Yes (breakdown-attached) |
| Haul-path grain spill | none | `recordHaulSpill` / `containHaulSpill` / `haulSpillContained` in `crop-haul.ts` | — | **No** — zero callers (see F-01) |
| Trailer carryover contamination | none | `trailerCarryoverBlocked`, `recordTrailerBedCleanout` (`crop-haul.ts`) | — | **No** — seam never seeded, no tool (see F-02) |
| Wet holding / mycotoxin | `haul_load` → `manage_storage` → `settle_elevator` | `advanceWetHoldingClocks` (`storage-logistics.ts`), `mycotoxinRiskIndex` (`drying.ts`) | index ≥ 50 → `sample` | Yes |
| Stale / wrong truck config | `activate_work_order` | `machineCapabilityVerdict` (`scheduler/machine-capability.ts`) | per-machine capability, service overdue, grounded, laid up, cold start, fuel-empty | Yes |
| Winter road work | `activate_work_order`, scheduler | `machineCapabilityVerdict` `COLD_START_REFUSED` | winter diesel seam | Yes |

## Per-truck reachability

- Opening truck `grain_truck_25t` (`machineId` = `grain_truck_25t`, `equipmentId` = `grain_truck_25t`, condition 60,
  engineHours 6500, tank 300 L, summer fuel, winter diesel false): every row above with "Yes" is reachable from the
  opening state (`src/farmbench/engine/scenario.ts#buildStartingState`).
- Second truck `grain_truck_second`: not in `equipment.starting_fleet`; it must be bought through `buy_machine`
  (`src/farmbench/tools/registry/machinery.ts`, order 44) with a 7-day `lead_time_days`, then receives a generated
  `machineId` `M-###` from `nextMachineId` (`src/farmbench/core/ids.ts`). Its equipment slot is
  `equipmentId: 'grain_truck_second'` and `isTruckMachine` (`scheduler/capacity.ts`) counts it only once
  `machineDelivered` returns true and condition > 0 and not outOfService/grounded.

## Exact anchors

- `src/farmbench/catalog/data/equipment.json` (`grain_truck_25t`, `grain_truck_second`, `starting_fleet`)
- `src/farmbench/engine/crop-haul.ts#haulLoadGate`, `#HaulLoadGateCode`, `#recordedHaulDistanceKmBasis`
- `src/farmbench/engine/scheduler/capacity.ts#TRUCK_EQUIPMENT_ID_PREFIX`, `#isTruckMachine`,
  `#TRUCK_DOUBLE_BOOKING_CODE`, `#truckDoubleBookingRefusal`
- `src/farmbench/engine/scheduler/index.ts#haulComplianceVerdict`, `#operatorQualifiedForOperation`
- `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_MACHINERY`, `#axleLimitLb`,
  `#springFrostRestrictionsActive`
- `src/farmbench/engine/machinery.ts#breakdownHazard`, `#rollBreakdown`, `#recordMachineSpill`,
  `#machineSpillCleanupQuoteCents`
- `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition`, `#settleMachineFireLoss`,
  `#settleMachineSpills`
- `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` (`haul_load`, `schedule_delivery`,
  `settle_elevator`)

Evidence class: **source-verified** (static read of current tree; no runtime probes).
