# Stage 2 - Quote and delivery

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` prices a delivered quantity with the bulk tier and delivery fee; live callers include the refuel tool (`src/farmbench/tools/registry/machinery-logistics.ts`, machinery-logistics.ts:1046), automation effects (automation-effects.ts:879), drying (drying.ts:1048), power (power-system.ts:375) and infrastructure (infrastructure.ts:788).
- The refuel tool charges the yard shortfall delivery and schedules an `input_delivery` for the next morning, refusing when the yard tank plus incoming plus shortfall would exceed `YARD_TANK_CAPACITY_L` (`TANK_CAPACITY`) and when cash is short (`INSUFFICIENT_FUNDS` with `borrow_operating_line`)
  (machinery-logistics.ts:1024-1057).
- The quote layers the catalog diesel base, active shocks and macro movement before the delivery fee (`dieselQuoteCentsPerL`, `deliveredFuelPriceCentsPerL`, machinery.ts:1361-1370; `lat.md/machinery-labor.md#Fuel and logistics`).

## What is broken or missing

- The yard-source refuel debits `fuel_expense` and credits `inventory` for the diesel drawn (machinery-logistics.ts:1116-1135), while the burn later debits `fuel` and credits `inventory` again (stage 6) - so the delivery/quote is correct but the expense is booked twice.
- The pump-source refuel debits `fuel_expense`/cash (machinery-logistics.ts:959-975); that fuel then has no inventory debit, yet burn credits inventory anyway.
- Delivered price for a shortfall is computed on the shortfall only, while the burn's delivered price is computed on the burn quantity, so the bulk tier can differ between purchase and consumption.

## Fix

- Separate the two events: refuel should move diesel from `inventory` to a tank asset (or expense it once), and burn should expense from the tank without touching `inventory`; price both legs with the same delivered-price helper on the same quantity basis.
