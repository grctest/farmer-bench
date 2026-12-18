# Stage 5 — Operation, capacity, buffers and refuelling

**Stage verdict: Fully functional.** The 12 L/h burn against the 400 L tank, the 5 L reserve, the 2,000 L yard tank, the shared catalog/shock/macro diesel quote, 15¢/L delivery and 2%/5% bulk tiers are all live, integer-safe and caller-proof.

## Evidence matrix

| Check | Source symbol | Finding / evidence class |
|---|---|---|
| Burn from tank | `machinery.ts#machineFuelBurnL` (#1552) + `machinery-system.ts:404-419,922` burn `fuelBurnAgainstReserve`; capacity stamped from catalog 400 L (`catalogFuelStamp`) | Confirmed — `source-verified` |
| Reserve | `machinery.ts#FUEL_TANK_RESERVE_L=5` (#1400); `machine-capability.ts:290-304` refuses binding at/below reserve with `FUEL_EMPTY`/`enablingTool:'refuel'`; `machinery.ts#FUEL_RESERVE_LOW_ALERT_CODE` | Confirmed — `source-verified` |
| Yard tank | `machinery.ts#YARD_TANK_CAPACITY_L=2000` (#1394); `refuelTank` (#613) fills without overfill; `refuel` handler draws FIFO and schedules next-morning delivery for shortfall (`registry/machinery-logistics.ts#refuelToolEntry` #991–1013) | Confirmed — `source-verified` |
| Diesel quote | `machinery.ts#dieselQuoteCentsPerL` (#1424): catalog base with `DIESEL_PRICE_CENTS_PER_L=120` fallback, supply-shock `fuel` multiplier, macro `commodityReferenceMovePct` coupling | Confirmed — `source-verified` |
| Delivery + bulk | `fuel-pricing.ts#FUEL_DELIVERY_FEE_CENTS_PER_L=15` (#24), `#FUEL_BULK_DISCOUNT_TIERS` (1000 L→5%, 500 L→2%, no stacking) (#16–19), `#fuelDeliveryCostCents` (#42); `machinery.ts#deliveredFuelPriceCentsPerL` (#1378) | Confirmed — `source-verified` |
| Elevator premium | `machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L=20` (#1397), applied in `refuel` pump source (#918–920) | Confirmed — `source-verified` |
| Caller-proof prices | `refuel` ignores caller `grade` for yard draws and echoes it in `ignoredArgs` (#820–836); integer litres required (`Number.isSafeInteger`) (#809); no caller price key in schema | Confirmed — `source-verified` |
| Outage recovery | `FUEL_EMPTY` / `FUEL_RESERVE_LOW` notices name `refuel`; mid-pass tank draw stops wear/hours on the dry tick and pauses the order (`machinery-system.ts:410-419,511-517`) | Confirmed — `source-verified` |

## Complete trace

- **Public tool / schema.** `refuel` (order 73, phase M/A/E) hand-written/fallback schema admits `machineId`, `litres` (integer), `source` (`yard`|`pump`), `grade`, `dry_run`; `refuel` with no `machineId` restocks the yard tank.
- **Registration / availability.** Single `refuelToolEntry`; no `prerequisite`; dry-run domain `machinery` enabled.
- **Handler → engine mutation.** `refuel` → quote → yard FIFO draw / pump purchase → `refuelTank` → ledger `fuel_expense`/`cash` or yard delivery → machine `fuelTankL`, `winterDiesel`, `coldStartRiskPct:0`.
- **Scheduler / Night caller.** `createMachinerySystem.run` handles `deliverDueFuel` (#268), per-tick burn, low-reserve and dry notices; scheduler posts work-order fuel cost from the same `dieselQuoteCentsPerL`.
- **Persisted state / invariants.** `machine.fuelTankL`, `fuelCapacityL`, `winterDiesel`, `coldStartRiskPct`; yard diesel lots and pending deliveries; `state/invariants.ts` non-negative money/fuel sweeps.
- **Observation / alert.** `get_machinery_status` publishes `fuelTankL`, `fuelCapacityL`, `fuelReserveL`, `usableFuelL`, `winterDiesel`, `coldExposureApplicable`; `FUEL_RESERVE_LOW`, `FUEL_EMPTY` alerts name `refuel`.
- **Ledger / NAV settlement.** Balanced `fuel_expense`/`cash` (pump) or `fuel`/`inventory` (yard delivery) postings; fuel cost folded into work-order expense; NAV machinery bucket from resale.
- **Exact source symbols.** `machinery.ts#machineFuelBurnL`, `#FUEL_TANK_RESERVE_L`, `#YARD_TANK_CAPACITY_L`, `#dieselQuoteCentsPerL`, `#deliveredFuelPriceCentsPerL`, `#refuelTank`; `fuel-pricing.ts#fuelDeliveryCostCents`, `#FUEL_BULK_DISCOUNT_TIERS`; `registry/machinery-logistics.ts#refuelToolEntry`.

No open findings. Litres and cents are integers at the boundary and no caller can set a price (`source-verified`).
