# Stage 4 — Settings and calibration

**Stage verdict: Fully functional.** All price constants named in the prompt are applied by a live quote/delivery path, not merely documented.

## Public tool / action and schema

- `refuel` (`source:'pump'|'yard'`, `litres`, `grade`, `machineId`) and the yard-only form (no `machineId`) share the same quote authority (`src/farmbench/tools/registry/machinery-logistics.ts#refuel`, order ~43.x).
- `manage_water_ops action:'heater'` installs a trough heater (state-derived cost `TROUGH_HEATER_COST_CENTS`); `action:'trough'` runs a priced ice-breaking round only when frozen.

## Handler → engine mutation → persisted state

- **120¢/L base** — `src/farmbench/engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L = 120` is the fallback of `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`, which prefers a catalog `diesel` product `base_price.amount_cents`, then applies supply-shock multiplier and corn macro coupling (lines ~1424–1455). Callers: `machinery-logistics.ts#refuel` (~845), `registry/inputs.ts` (~967), `observe.ts#buildObservation` (~287), `scheduler/index.ts#postWorkOrderCosts` (~2135), `machinery.ts#fuelConsumptionPosting` (~1345).
- **15¢/L delivery fee** — `FUEL_DELIVERY_FEE_CENTS_PER_L = 15` (`fuel-pricing.ts#24`) applied in `fuelDeliveryCostCents` (line ~53), `deliveredFuelPriceCentsPerL` (`machinery.ts#1378`), `scheduleFuelDelivery` (`machinery-logistics.ts#1262`) and published in observation.
- **2%@500 L, 5%@1000 L** — `FUEL_BULK_DISCOUNT_TIERS` (`fuel-pricing.ts#16–19`) is consumed by `fuelBulkDiscountRate` (no stacking, highest qualifying tier) and applied to delivered quantity in `fuelDeliveryCostCents` (line ~54) and re-reported by `scheduleFuelDelivery` (`discountRate`, `discountCents`). A caller cannot self-assign a tier: `litres` is validated as a safe integer and the rate is looked up in source; there is no caller `discountRate` argument.
- **+20¢/L elevator premium** — `src/farmbench/engine/machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L = 20`, applied only on the pump path (`machinery-logistics.ts#920`) and published in observation (`observe.ts#296`). A yard delivery does not pay it.
- **Next-morning scheduling** — `src/farmbench/tools/registry/machinery-logistics.ts#nextMorning` returns `day+1` (or year+1 day 1 on day 365); `#scheduleFuelDelivery` stamps `dueDay`/`dueYearIndex` into a `fuel_delivery` scheduled item with a unique id and a one-time `prepaid_expenses`/`cash` posting; `#deliveryOutsideHorizon` refuses a day-365 order with `LIMIT_REACHED`.
- **5 L reserve** — `FUEL_TANK_RESERVE_L = 5` (`machinery.ts#1400`) is consumed by `fuelBurnAgainstReserve` (line ~1504) and `lowFuelReserveObservation`; no tool argument can lower it.
- **Water settings** — heater (`water-operations.ts#installTroughHeater`, cap 16, priced once per herd) and rotation/ice-breaking (`#checkStockWater`); both are state-derived and costed.

## Scheduler / Night caller

`src/farmbench/engine/machinery-system.ts#deliverDueFuel` settles the dated order on the due morning; `src/farmbench/engine/labor-system.ts` calls `advanceWaterOpsNight` for frost arms; `src/farmbench/engine/events.ts` and `structure-wear-night.ts` move condition used by the water gate.

## Observation / alert / ledger / NAV

`buildObservation.fuel` republishes quote, fee, premium, tiers, reserve and yard level; `scheduleFuelDelivery` posts cash once and `deliverDueFuel` posts `inventory`/`prepaid_expenses` once, keyed by unique scheduled/lot ids. No caller price key survives: `refuel` echoes ignored grade keys; `sell_structure` echoes price keys.

## Exact source symbol

`src/farmbench/engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L`/`#FUEL_DELIVERY_FEE_CENTS_PER_L`/`#FUEL_BULK_DISCOUNT_TIERS`/`#fuelDeliveryCostCents` · `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`/`#deliveredFuelPriceCentsPerL`/`#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L`/`#FUEL_TANK_RESERVE_L` · `src/farmbench/tools/registry/machinery-logistics.ts#scheduleFuelDelivery`/`#nextMorning`/`#deliveryOutsideHorizon`.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| 120¢ base, 15¢ fee, 2%/5% tiers have live callers | source-verified | quote + delivery helpers above | Pass |
| +20¢/L premium applied on pump fills | source-verified | `machinery-logistics.ts#refuel` line ~920 | Pass |
| Next-morning activation is dated and one-shot | source-verified | `#scheduleFuelDelivery`, `#deliverDueFuel` | Pass |
| 5 L reserve cannot be consumed or caller-lowered | source-verified | `#fuelBurnAgainstReserve`, `#lowFuelReserveObservation` | Pass |
| Day-365 delivery is impossible in a one-year run | source-verified arithmetic | `#nextMorning`, `#deliveryOutsideHorizon` | Pass (impossibility, not a defect) |

Back to the [pack index](README.md).
