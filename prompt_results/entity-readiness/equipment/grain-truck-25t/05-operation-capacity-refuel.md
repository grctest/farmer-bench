# 5. Operation, capacity, buffers and refuelling

## Scope

The truck burns 0.35 L/km from a 300 L tank and waits at the elevator. Verify `refuel`
(2000 L yard tank, 5 L reserve), `dieselQuoteCentsPerL`, `deliveredFuelPriceCentsPerL`
(15¢/L delivery, 2% at 500 L, 5% at 1000 L), the +20¢/L elevator pump, that queue wait is a
real time cost, fuel-outage gating with an actionable refuel path, and integer litres/km/cents
with no caller-controlled price.

## Evidence matrix

| Stage gate | Public tool / symbol | Exact source | Handler | State mutation | Observation / ledger | Evidence |
|---|---|---|---|---|---|---|
| Refuel | `refuel` (`machinery-logistics.ts:774`) | integer `litres > 0`, `source: yard|pump` | `refuelToolEntry` | `fuelTankL` fill (clamped to capacity), `winterDiesel` | pump debit `fuel_expense`/`cash`; yard FIFO + next-morning delivery | source-verified |
| Yard tank | `YARD_TANK_CAPACITY_L = 2000`, `FUEL_TANK_RESERVE_L = 5` | `yardDieselLitres`, `orderYardFuel` | `refuel` | yard stock drawn FIFO | delivery shortfall scheduled | source-verified |
| Diesel quote | `machinery.ts#dieselQuoteCentsPerL` | catalog `diesel` base else `DIESEL_PRICE_CENTS_PER_L = 120`, shocks + macro | `refuel`/`placeInputOrder` | — | readout | source-verified |
| Delivered price | `machinery.ts#deliveredFuelPriceCentsPerL` | `(base + 15) × (1 - discount)`, `FUEL_BULK_DISCOUNT_TIERS` 500 L→2%, 1000 L→5% | fuel order | — | order readout | source-verified |
| Elevator pump | `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L = 20` | `source: 'pump'` | `refuel` | pump debit | `effectiveCentsPerL` | source-verified |
| Fuel-outage gate | `machineCapabilityVerdict` | `fuelTankL <= 5` → `FUEL_EMPTY {enablingTool: refuel}` | activate | — | refusal non-destructive | source-verified |
| Queue wait | `elevatorQueueCost`, `queueIdleCostCents` (4,500¢/h, 10 h/day, 500 bu/h) | `src/farmbench/engine/elevator.ts` | `unifiedReceivingQueue` | idle cost returned at `haul_load`; posted only at `settle_elevator`/`sell_spot` | `queueWaitHours`, `queueIdleCents`; `DELIVERY_DEFERRED` on over-capacity | source-verified (finding F-GT-05) |
| Distance fuel | `roadHaulBurnL` | 0.35 L/km, 300 L tank | tick | tank draw | defect F-GT-01 | source-verified |

## Trace

1. `refuel` validates a positive safe-integer litre amount and source (`yard`/`pump`), quotes
   the shared `dieselQuoteCentsPerL` (catalog diesel base → `120` fallback, supply shocks,
   macro coupling), and for a pump adds `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` (20). The pump
   path debits `fuel_expense`/`cash` and stamps `winterDiesel` from the grade; the yard path
   draws yard stock FIFO and schedules a next-morning delivery for any shortfall, honouring
   the 2,000 L tank cap and `TANK_OVERFILL`/`TANK_FULL` codes. A caller `grade` on a yard
   draw is disclosed in `ignoredArgs`.
2. `fuelBurnAgainstReserve` never lets the tank fall below 5 L; a dry draw sets the order's
   `FUEL_EMPTY` gate with `enablingTool: refuel`.
3. The queue is real arithmetic: `elevatorQueueThroughput` derives wait hours and
   `queueIdleCostCents` prices 4,500¢/h. `haul_load` returns both; `settle_elevator` posts
   the idle debit `marketing ← cash` and folds it into the ticket. However `haul_load` posts
   nothing for the wait and the wait does not delay the truck or the tick, so an agent that
   hauls without settling pays no queue cost (finding F-GT-05).
4. On a live haul order the burn is driven by field plan distance rather than the 18–42 km
   destination distance (finding F-GT-01).

## Status

- Evidence: `source-verified`; runtime not probed.
- Outcome: **Partially functional**. Refuel, yard tank, reserve, pricing tiers and the
  elevator pump are wired; queue wait is posted only at settlement, and haul distance fuel
  is defective.
- Findings: F-GT-05 (queue idle), F-GT-01 (distance fuel).

