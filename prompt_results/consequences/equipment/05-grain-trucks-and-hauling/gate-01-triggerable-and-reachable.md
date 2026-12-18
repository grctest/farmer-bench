# Gate 1 - Triggerable and reachable

Run identity: seed 1, standard (`realism_v1`), full observability, baseline
perturbation, standard difficulty, pragmatist stance, 365 days. Opening scenario `standard`. No runtime probe.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `haul_load` (logistics, phase `M/A/E`; `fieldId`, `lotId`, `bushels`, `dest`, `machineId`, `operatorId`), `schedule_delivery`, `settle_elevator`, `get_elevator_matrix`, `sell_spot` (`scheduleHaul`/`truckId`), `activate_work_order`, `repair_machine`, `refuel`, `calibrate_equipment`, `buy_machine`, `sell_machine`, `list_machine_auction`/`settle_machine_auction`, `manage_storage`, `respond_to_incident`, `end_phase`/`end_day` |
| Registration/availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState` - phase window only for these entries; `hire_contractor` additionally gated by `externalLaborAllowed`; no farm-state prerequisite on haul/booking/settlement |
| Handler | `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` (`haul_load`, `schedule_delivery`, `settle_elevator`, `get_elevator_matrix`, `scheduleHaulBooking`); `.../machinery-logistics.ts#calibrateToolEntry`/`#refuelToolEntry`/`#unloadGrainToolEntry`; `.../machinery-repair.ts#repairToolEntries`; `.../machinery.ts#machineryToolEntries` |
| Engine mutation | `src/farmbench/engine/crop-haul.ts#haulLoadGate` / `#applyHaulWorkOrder`; `src/farmbench/engine/scheduler/index.ts#haulComplianceVerdict`; `src/farmbench/engine/scheduler/capacity.ts#truckDoubleBookingRefusal`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (dispatch, truck slots, CDL, axle/GVW/payload); `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (wear, fuel, fire, spills, odometer); `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` (Night) |
| Persisted state | truck condition/engineHours/odometerKm/fuelTankL/fuelGrade/winterDiesel/outOfService/readyTick/repair stamps; source lot split; received lot `L-<order.id>-ELEV` with provenance; `elevator.tickets`/`settlements`; delivery bookings; work-order progress/distance; notices |
| Observation/alert | `get_elevator_matrix` per-buyer remaining capacity; `get_machinery_status` fuel/service/odometer stamps; `get_work_orders`; observation alerts `MACHINE_FIRE`, `FUEL_RESERVE_LOW`, `WET_HOLDING_LIMIT`, `SILO_HEATING`, `DELIVERY_WINDOW_MISSED`, `CAPACITY_SHORTFALL`, `MACHINE_GROUNDED`, `IMPLEMENT_STRUCTURAL_BREAK`, `FROZEN_GROUND`; worker `activeLoad`/`blockedHauls` (`src/farmbench/engine/observe-views.ts`) |
| Recovery action | split load into a smaller re-haul, wait for thaw, `repair_machine`, `refuel`, `buy_machine` second truck, `hire_contractor` (recorded-only for hauling), `manage_storage` dry/bait, `sell_machine` |
| Buyer/disposal gate | `src/farmbench/engine/elevator.ts#assertLotSaleable`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`; `src/farmbench/engine/storage-logistics.ts#storagePestBuyerGate` |
| Ledger/NAV settlement | freight `marketing`/`cash` at `haul_load`; handling fee `storage`/`cash` at completion; sale through `src/farmbench/engine/markets.ts#sellSpotLot`; NAV through `src/farmbench/engine/scoring.ts#computeNav` (machinery = `resaleValueCents`) |
| Exact source symbol | `src/farmbench/engine/crop-haul.ts#haulLoadGate`, `#applyHaulWorkOrder`, `#recordedHaulDistanceKmBasis`, `#HaulLoadGateCode`; `src/farmbench/engine/elevator.ts#truckLoadsForBushels`, `#ELEVATOR_HANDLING_CENTS_PER_BU`, `#TRUCK_PAYLOAD_SHORT_TONS`, `#DEFAULT_BUSHEL_WEIGHT_LB`; `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_MACHINERY`, `#axleLimitLb`, `#springFrostRestrictionsActive` |
| Evidence class | source-verified |

## Reachability results by case

| Case | Reachable from a public path? | Evidence |
|---|---|---|
| N1 overload (payload/GVW/axle) | Yes. `haul_load` runs `haulLoadGate` before the order exists, and activation re-checks `haulComplianceVerdict`; coded refusals `PAYLOAD_EXCEEDED`, `GVW_BREACH`, `SPRING_FROST_AXLE_LIMIT`, `AXLE_FROST_LIMIT`. | source-verified |
| N2 no booking | Yes. `haul_load` returns `SLOT_REQUIRED` unless a same-day booking covers the bushels. | source-verified |
| N2 no CDL | **Not reachable with the published catalog.** The longest published destination is `processor` at 42 km (26.1 statute miles) vs the 150-mile farm exemption, so `cdlGateForHaul` always returns `OK` for owner and hired hands; the `REGULATORY_BLOCK` branch needs a tighter engine/test seam (`cdlExemptMiles`), which hire-time declarations cannot write. | source-verified (`src/farmbench/engine/task-assignments.ts#FARM_CDL_EXEMPT_MILES`, `#cdlGateForHaul`; `src/farmbench/tools/registry-work-order-activation.ts`) |
| N2 truck unserviceable | Yes. Grounded/out-of-service/laid-up/undelivered/overdue-service truck refused by `machineCapabilityVerdict` (`MACHINE_OUT_OF_SERVICE`, `MACHINE_LAYED_UP`, `DUE_SERVICE`, `MACHINE_NOT_DELIVERED`). | source-verified |
| N3 wet/contaminated lots | Yes for wet holding, bin mixing and pests (`market-system.ts` Night shrink, `binGradeAfterMixing`, `storagePestBuyerGate`). Trailer carryover is **not reachable** (no writer for `extendedSystems.trailerBeds`). | source-verified |
| N4 one truck breaks | Yes. Night breakdown sets `outOfService`/`readyTick`; `capacityResourcesForState` counts only serviceable `grain_truck*` units, so the shared slot disappears. | source-verified |
| N5 crash/structural/spill | Structural tillage break and machine fire are reachable; **machine/haul spill is not** - `recordMachineSpill`, `recordHaulSpill`, `containHaulSpill` have no caller in `src/`. | source-verified |
| N6 year-boundary carryover | Reachable structurally: rollover is clock-only (`src/farmbench/engine/clock.ts#advancePhase`) and no machinery/lot reset writer exists. | source-verified |
| N7 repair/clean/resell/pledge | Repair, sale, auction and collateral pledge are reachable; `clean_trailer_bed` is **not registered**. | source-verified |
| N8 double-book + fire | Double-book refusal reachable via `activate_work_order`/`haul_load`; Night fire reachable only through the seeded 2%/machine-year ignition on machines that worked that Night. Spill cleanup unreachable. | source-verified |
| P1 correct load/booking/driver/route | Yes. | source-verified |
| P2 prompt repair/refuel/clean + second truck | Repair/refuel/second truck yes; trailer clean no. | source-verified |
| P3 service/calibrate/winterize | `schedule_maintenance` and `refuel` yes; truck tyre calibration is reachable but has no haul-fuel consequence (see Gate 3). | source-verified |

## Verdict

**Partially functional.** Every haul, booking, loading-limit, service, breakdown,
fire and settlement case is triggerable; CDL refusal is unreachable under the
published distances, and the spill and trailer-carryover cases are advertised in
docs but have no trigger.
