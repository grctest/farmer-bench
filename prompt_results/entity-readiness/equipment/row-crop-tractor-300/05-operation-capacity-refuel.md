# Stage 5: Operation, capacity, buffers and refuelling

**Stage verdict: Fully functional** — evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `refuel` (`machinery-logistics.ts#refuelToolEntry`, order 73) registered once with declared integers/aliases; `get_machinery_status` reads tank/reserve. |
| Reachable | PASS | Yard/pump sources validated; `POWER_UNIT_REQUIRED`, `TANK_FULL`, `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR` name enabling tools. |
| Executed | PASS | Handler quotes once and posts ledger/stamps tank; yard shortfall schedules next-morning delivery. |
| Effective | PASS | Litres and cents integers; fuel grade/contamination stamped from drawn lots; 26 L/h burn debited. |
| Observable and recoverable | PASS | `FUEL_RESERVE_LOW` → `refuel`; tank/usable/reserve in status. |
| Settled and durable | PASS | Fuel expense vs inventory posting once; `refuelTank` capacity-clamped. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Trace

- **Burn.** 26 L/h catalog rate (`equipment.json`), `machineFuelBurnL` (`machinery.ts:1552–1583`) adds calibration + terrain + fuel-quality uplifts; `createMachinerySystem` computes `burnL` for the power unit and calls `fuelBurnAgainstReserve` (`machinery.ts:1493–1513`), keeping the 5 L floor.
- **Refuel tool.** `source` ∈ `{yard, pump}`; `litres` must be a positive safe integer. Caller `grade` is a request label echoed in `ignoredArgs` for yard draws; grade comes from consumed lot stamps (`consumeDiesel`), refusing an ungraded lot with `VALIDATION_ERROR` and `get_inventory` enabling tool. Pump grade is the caller's purchase choice (fresh load).
- **Price authority.** `dieselQuoteCentsPerL` (`machinery.ts:1424`) uses catalog diesel `base_price.amount_cents` with the 120¢/L fallback (`fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L`), applies `activeSupplyShocks`/`supplyShockPriceMultiplier` and macro `commodityReferenceMovePct`. No caller price is honoured.
- **Bulk/delivery.** `fuelDeliveryCostCents(shortfall, dieselCentsPerL)` and `deliveredFuelPriceCentsPerL` apply 15¢/L delivery fee and bulk tiers 2% at ≥500 L, 5% at ≥1,000 L (`fuel-pricing.ts#FUEL_DELIVERY_FEE_CENTS_PER_L`, `#FUEL_BULK_DISCOUNT_TIERS`, `#fuelBulkDiscountRate`); yard draw capped at `YARD_TANK_CAPACITY_L` 2000 with next-morning delivery for shortfall; elevator pump adds `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` 20.
- **Outage gate.** `fuelBurnAgainstReserve` marks `dry` when requested burn exceeds usable litres; the order pauses with `machine refuel — tank dry` and a `FUEL_RESERVE_LOW`/refuel alert (`machinery-system.ts:588–600`, `observe-alerts.ts` code→tool map).
- **Ledger/NAV.** Pump: `fuel_expense` debit / `cash` credit. Yard: `fuel_expense` debit / `inventory` credit for consumed value; delivery cost posted via `orderYardFuel`. `stampMachineFuelQuality` records grade/contamination so later burn/wear/quotes read persisted truth.
- **Symbols.** `machinery.ts#machineFuelBurnL`, `#refuelTank`, `#dieselQuoteCentsPerL`, `#deliveredFuelPriceCentsPerL`, `#fuelConsumptionPosting`, `#fuelBurnAgainstReserve`, `#lowFuelReserveObservation`, `#FUEL_TANK_RESERVE_L`, `#YARD_TANK_CAPACITY_L`, `#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L`; `fuel-pricing.ts#fuelDeliveryCostCents`, `#fuelBulkDiscountRate`, `#FUEL_BULK_DISCOUNT_TIERS`; `machinery-logistics.ts#refuelToolEntry`; `machinery-system.ts#createMachinerySystem` fuel draw.

## Entity-specific checks

- Litres and cents are integers (`litres` safe-integer validated; quote uses `Math.round`/`Math.max(1, ...)`); no caller-controlled price.
- 500 L tank capacity is catalog authority (`fuel_capacity_l=500`); `refuelTank` clamps fill to capacity.
- Mid-job fuel outage gates work with an actionable `refuel` path, not a silent no-op.
- Yard diesel opening lot is summer/clean (`scenario.ts#OPENING_DIESEL_LOT`); winter grade gating is state-derived from consumed lots.

## Findings

- No stage-specific finding.

Back to the [pack index](README.md).
