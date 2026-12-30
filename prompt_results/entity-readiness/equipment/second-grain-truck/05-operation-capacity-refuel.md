# Stage 5 — Operation, capacity, buffers and refuelling

## Status

**Partially functional.** Refuelling, the shared 2,000 L yard tank, bulk
pricing, the pump premium and the 5 L reserve are implemented. The elevator
queue wait is computed and quoted but never settled or turned into a time cost
on the owned-truck `haul_load` path (SGT-F-01), and the haul still pays full
commercial freight (SGT-F-07).

## Evidence matrix

| Requirement | Public tool / action | Registration / availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol (evidence class) |
|---|---|---|---|---|---|---|---|---|---|
| Truck burns 0.35 L/km from its 300 L tank | automatic on haul progress | catalog `fuel_l_per_km = 0.35`, `fuel_capacity_l = 300`; fuel stamped at acquisition (`catalogFuelStamp`) | machinery tick | `roadHaulBurnL` draws `fuelBurnAgainstReserve`; never below 5 L; dry tank pauses order | `createMachinerySystem` | `machine.fuelTankL`, `fuelCapacityL`; invariants bound | `FUEL_RESERVE_LOW` alert (`refuel`) | tank inventory draw | `engine/machinery-system.ts#roadHaulBurnL`, `engine/machinery.ts#fuelBurnAgainstReserve` (source-verified) |
| Refuel from 2000 L yard tank, 5 L reserve | `refuel` (`machineId`, `litres`, optional `source: yard|pump`, optional `grade`) — generated schema | `machinery`; phase `M/A/E`; machine id must exist; `litres` positive integer | `refuelToolEntry` | yard draw FIFO from diesel inventory; shortfall schedules next-morning delivery; capacity check against `YARD_TANK_CAPACITY_L = 2000`; sets `winterDiesel` only if every drawn litre is winter grade; pump path adds 20¢/L; `refuelTank` caps at tank capacity | next-morning `orderYardFuel` delivery is a scheduled item processed at the Morning/ETa tick | tank litres, inventory lots, `winterDiesel`, `coldStartRiskPct=0` on winter pump fill; invariants bound | `get_machinery_status` reports `fuelTankL`, `usableFuelL`, `lowFuelReserve` | `fuel_expense`/`cash` for pump; yard deliveries post via input order; `ledger` once | `tools/registry/machinery-logistics.ts#refuelToolEntry`, `engine/machinery.ts#YARD_TANK_CAPACITY_L`, `#FUEL_TANK_RESERVE_L`, `#refuelTank` (source-verified) |
| Two concurrent truck refuels cannot overdraft the yard tank | two `refuel` calls | sequential state machine; yard stock read per call | same | first draws up to stock, second draws the remainder and schedules the rest; `TANK_CAPACITY` rejects if yard + incoming + shortfall > 2000 L | delivery scheduled next morning | inventory + scheduled item; no negative fuel lot | response returns `fuelTankL` and `source` | cash only for shortfall delivery | `tools/registry/machinery-logistics.ts#refuelToolEntry` (source-verified) |
| Diesel quote uses catalog base, shock + macro | `refuel` / `get_input_market` read | `dieselQuoteCentsPerL` reads `products` row `diesel.base_price` (fallback 120¢) then `supplyShockPriceMultiplier` and `macroAdjustedUnitPriceCents` | refuel / input quote | — | — | — | — | quote only; order posts | `engine/machinery.ts#dieselQuoteCentsPerL` (source-verified) |
| Delivered price adds 15¢/L and bulk tier (2% at 500 L, 5% at 1,000 L) | `refuel` yard delivery path / input order | `deliveredFuelPriceCentsPerL` = `(base + 15) × (1 − bulkRate)`; `FUEL_BULK_DISCOUNT_TIERS` | refuel / input order | `fuelDeliveryCostCents` | — | delivery scheduled item | — | cash debit on delivery | `engine/machinery.ts#deliveredFuelPriceCentsPerL`, `engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` (source-verified) |
| Elevator pump adds 20¢/L | `refuel` with `source: pump` | `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L = 20`; winter grade selectable at pump | refuel | immediate cash `fuel_expense` debit, `fuelTankL` filled, grade stamped | — | `winterDiesel` true if pump summer? (pump grade is caller purchase choice) | — | cash debit | `engine/machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` (source-verified) |
| Shared elevator queue (first and second truck) | `haul_load`, `schedule_delivery`, `settle_elevator` | `receivingCapacityBu` per buyer band (grain-handling `receiving.json`); `remainingReceivingBu` subtracts farm bookings + competitor queue | `haul_load` calls `unifiedReceivingQueue` | **quote only**: response carries `queueWaitHours`/`queueIdleCents`; `applyHaulWorkOrder` posts no idle cost and adds no wait time (SGT-F-01) | — | `scheduled` delivery bookings; per-buyer capacity | `get_elevator_matrix` / `get_elevator_slots` expose free capacity | no queue ledger for owned haul; `settle_elevator`/`sell_spot` do post `queue_idle` | `tools/registry/logistics.ts#unifiedReceivingQueue`, `engine/elevator.ts#queueIdleCostCents` (source-verified) |
| Adding the second truck does not simply re-order the same queue | — | per-buyer receiving capacity gates each booking; two trucks must book capacity (or different buyers); but queue wait/demurrage is not settled (SGT-F-01) | — | — | — | `scheduled` rows | matrix shows used/free per buyer | — | `tools/registry/logistics.ts#receivingDestinationCapacities` (source-verified) |

## Derived arithmetic

- Tank: 300 L × 0.35 L/km → ~857 km range; a 18 km elevator round trip uses
  ~6.3 L per load (1 load = 892 bu); two parallel trucks each burn their own.
- A 1,000 L yard delivery gets the 5% tier: `(120 + 15) × 0.95 = 128.25¢/L`;
  a 500 L delivery gets `(120 + 15) × 0.98 = 132.3¢/L`; pump is 140¢/L.
- Elevator pump +20¢/L is on top of the current diesel quote.

## Findings

- **SGT-F-01 (High):** queue wait is quoted but not settled/timed on the
  owned-truck `haul_load` path.
- **SGT-F-07 (Medium):** owned truck still pays commercial freight.

## Assessment

The refuel and pricing mechanics are complete and the yard tank is a genuine
shared resource. The shared elevator queue is observable but not economically
binding on the owned-haul completion path.
