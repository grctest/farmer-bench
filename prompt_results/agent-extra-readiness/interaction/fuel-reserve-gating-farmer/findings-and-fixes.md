# Findings and fixes — fuel-reserve gating farmer

Severity: HIGH = mechanic partially cosmetic on the live path; MEDIUM = agent-visible/price-authority gap; LOW = clarity.

## MEDIUM-1 — Scheduler burn posting ignores the delivered/bulk price

`src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts:1707-1713` uses `DIESEL_PRICE_CENTS_PER_L * fuelMultiplier` for machines in the on-board fuel regime, while non-regime machines use `deliveredFuelPriceCentsPerL(burnLitres) * fuelMultiplier` (1714–1722). `lat.md/machinery-labor.md#Fuel and logistics` promises bulk discounts and delivery fees as real operating expense. Result: a 5% bulk saving at refuel does not reduce the per-litre burn debit.

**Fix**: stamp `fuelPriceCentsPerL` onto the machine when `refuel` fills it (`tools/registry/machinery-logistics.ts#refuel` paths at 586–659 and 661–805), then pass that quote into `fuelConsumptionPosting` in `postWorkOrderCosts`. Keep the fallback to `DIESEL_PRICE_CENTS_PER_L` for legacy machines without a stored quote.

## MEDIUM-2 — Pump refuel does not use `fuelDeliveryCostCents`

`tools/registry/machinery-logistics.ts:586-588` charges `fill * (dieselCentsPerL + ELEVATOR_PUMP_PREMIUM_CENTS_PER_L)`. Runtime probe (seed 1): 60 L cost 8400¢ (140¢/L), while `fuelDeliveryCostCents` (120+15 base/fee, 2–5% bulk tiers) would quote differently. The docs name `fuelDeliveryCostCents` as the delivered-fuel authority.

**Fix**: call `fuelDeliveryCostCents(fill, dieselCentsPerL)` for the pump path and add the pump premium as a separate, labelled line item (or fold it into the helper with an explicit parameter), so the quoted price matches the ledger for both sources.

## MEDIUM-3 — Dry-tank recovery is not surfaced by `get_work_order_resume`

`tools/registry/scheduler.ts#get_work_order_resume:1056-…` returns `{allowed, action, workOrderId}` without tank/reserve. The gate itself (`scheduler/machine-capability.ts#machineCapabilityVerdict:252-267`) does return `FUEL_EMPTY` with `enablingTool:'refuel'`, and `machinery-system.ts:466-477` pauses with reason `machine refuel — tank dry`, but the agent must query `get_machinery_status` to connect them.

**Fix**: include `reason`, `fuelTankL`, `reserveL: FUEL_TANK_RESERVE_L` and `enablingTool:'refuel'` in the resume tool's data, derived from `machineCapabilityVerdict`.

## LOW-1 — No burn forecast in the observation/capacity surface

`buildObservation` and `get_action_capacity` show capacity but not projected litres; `machineFuelBurnL` is engine-only.

**Fix**: add `fuelBurnForecastL` to `get_action_capacity` from active orders and catalog burn rates.

## Non-findings (verified working)

- `refuelTank` has live callers in the logistics tool (622, 709); the fill/clamp is not duplicated inline — source-verified.
- `FUEL_TANK_RESERVE_L` is consumed by burn clamp, capability gate, low-reserve notice and observation helpers — source-verified and probe-observed.
- `machineFuelBurnL` reduces the physical tank on the machinery tick — source-verified.
- `fuelDeliveryCostCents` prices yard shortfall deliveries and posts `prepaid_expenses`/`cash`; diesel arrives next morning as an inventory lot — source-verified.
- `FUEL_EMPTY` gate refuses work at/below reserve with `refuel` enabling tool — source-verified.
