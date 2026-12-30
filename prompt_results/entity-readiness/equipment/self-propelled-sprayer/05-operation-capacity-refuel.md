# 5. Operation, capacity, buffers and refuelling

## Scope

12 L/h burn from a 400 L tank. Verify `refuel` draws from the 2,000 L yard tank with a 5 L reserve, `dieselQuoteCentsPerL` bases on the catalog diesel price (120¢/L fallback) with supply-shock/macro adjustment, `fuelDeliveryCostCents` adds 15¢/L delivery with 2% at 500 L and 5% at 1,000 L, elevator pump +20¢/L where relevant, mid-pass outage gating with an actionable refuel path, and integer litres/cents with no caller price.

## Evidence matrix

| Trace element | Value (source-verified on 2026-12-29) |
|---|---|
| Burn rate | Sprayer catalog `fuel_l_per_hour: 12`, `fuel_capacity_l: 400`; `machineFuelBurnL` uses the catalog rate via `fuelRateLPerHour` |
| Yard tank capacity | `YARD_TANK_CAPACITY_L = 2000` (`machinery.ts`); `refuel` tracks `yardDieselLitres(state)` and refuses `TANK_CAPACITY` when yard + pending + shortfall > 2,000 |
| Reserve | `FUEL_TANK_RESERVE_L = 5`; `fuelBurnAgainstReserve` never burns below 5 L; `machineCapabilityVerdict` refuses `FUEL_EMPTY` at ≤ 5 L with `enablingTool: refuel`; `lowFuelReserveObservation` reports `usableL` |
| Diesel quote | `#dieselQuoteCentsPerL`: catalog diesel `base_price.amount_cents` when present, else `DIESEL_PRICE_CENTS_PER_L` (120); applies `activeSupplyShocks` → `supplyShockPriceMultiplier(..., 'fuel', productId)` and `macroAdjustedUnitPriceCents` with commodity reference move |
| Delivery pricing | `fuelDeliveryCostCents(litres, dieselCentsPerL)`: `gross = litres × (max(120, diesel) + 15)`; discount `+ fuelBulkDiscountRate(litres)` = 5% at ≥ 1,000 L / 2% at ≥ 500 L / 0 (no stacking) |
| Elevator pump | `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L = 20`; pump path charges `fill × (diesel + 20)` |
| Refuel tool | `refuel` (order 73, phase `M/A/E`, `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`) |
| Refuel schema | `machineId` (optional for yard restock), `litres` (positive integer), `source` (`yard`/`pump`), optional `grade` (`summer`/`winter`) — caller grade is a request label echoed in `ignoredArgs`; tanks grades come from persisted lots |
| Refuel gates | `VALIDATION_ERROR` (bad litres/source/grade), `UNKNOWN_ID`, `POWER_UNIT_REQUIRED`, `TANK_FULL`, `INSUFFICIENT_FUNDS` (names `borrow_operating_line`), `TANK_CAPACITY`, `FUEL_CONTAMINATED` / `FUEL_GRADE_MISMATCH` (fuel exit gate), `VALIDATION_ERROR` for ungraded lots, `LIMIT_REACHED` near horizon |
| Refuel mutations | Yard path consumes `fromYard` FIFO from diesel lots, posts `fuel_expense` debit / `inventory` credit, schedules next-morning delivery for the shortfall via `scheduleFuelDelivery` (posts `prepaid_expenses`); pump path posts `fuel_expense`/cash directly; both update `machine.fuelTankL`, `fuelCapacityL`, `winterDiesel` and clear `coldStartRiskPct` on winter grade |
| Mid-pass outage | `createMachinerySystem` resolves the tank draw before wear; a dry burn sets `fuelTankL` to the reserve floor, adds `dry`, pauses the order (`machine refuel — tank dry`), and posts a `FUEL_RESERVE_LOW` notice naming `refuel`; no wear/hours accrue that tick |
| Caller price | No refuel argument sets cents; diesel price is computed from persisted catalog + shock + market state |
| Units | `litres` must be a positive safe integer (`Number.isSafeInteger`); tanks stored to 2 dp; cents are `Math.round`ed integers |
| Invariants | `invariants.ts` checks non-negative money; `invariants-extra.ts` validates machine state |

## Gate verdicts

- **Exposed**: yes — one `refuel` entry. (The prompt's "5 L reserve" is the machine-tank reserve; the yard tank's own published constant is capacity 2,000 L.)
- **Reachable**: yes — with cash or credit for a yard delivery / pump fill.
- **Executed**: yes — handler draws stock/posts ledger, `createMachinerySystem` burns from the tank.
- **Effective**: yes — fuel litres, cash, `fuel_expense`, delivery orders and pause state all change.
- **Observable/recoverable**: yes — `FUEL_EMPTY` and `FUEL_RESERVE_LOW` name `refuel`; `get_machinery_status` exposes `fuelTankL`, `usableFuelL`, `lowFuelReserve`.
- **Settled/durable**: yes — inventory/lots, ledger, scheduled delivery, machine state.
- **Repeatable/economical**: static only.

## Stage verdict

**Fully functional (static)**.

## Findings

None open in this stage.

