# Stage 2 — Delivery pricing

Bulk tiers and the delivery fee must price delivered volume only, and the result must not fall below the published floor or throw on a reachable shortfall.

## Verdict

**Partially functional (source-verified).** The yard-delivery path applies the tier to the delivered volume and floors the per-litre base at 120 c/L inside `fuelDeliveryCostCents`. Two defects undermine the contract: a fractional shortfall reaches an integer-only cost helper and throws a harness error (D-02); tankless/TMR burn is also priced through the delivered-price helper, so non-delivered operating burn carries the 15 c/L fee and tier (D-04). Catalog fee/tier duplication remains (D-07).

## Evidence matrix

| Check | Result | Evidence class | Exact source | Notes |
| --- | --- | --- | --- | --- |
| Non-stacking tiers (500 L → 2%, 1,000 L → 5%) | pass | source-verified | `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`, `#fuelBulkDiscountRate` | Highest matching tier returned; `litres` must be finite and non-negative. |
| Tier applies to delivered volume in `refuel` yard order | pass | source-verified | `src/farmbench/tools/registry/machinery-logistics.ts#orderYardFuel`, `#scheduleFuelDelivery` | Full yard restock passes `litres`; a machine shortfall passes `shortfall` (not total tank fill). |
| Delivery fee and discount computed on total delivered cost | pass | source-verified | `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` | `gross = litres × (base + 15)`, minus `round(gross × tier)`. At 1,000 L: 128,250 c (128.25 c/L); at 500 L: 66,150 c (132.30 c/L). |
| No price below the published floor | partial | source-verified | `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` | Floors the per-litre base at the code constant `DIESEL_PRICE_CENTS_PER_L` (120), not the catalog base; effective delivered prices remain above 120 under the current tiers. Pump and burn paths do not use this floor. |
| Fractional delivered volume handled | fail | source-verified | `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents`; `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` | `fuelDeliveryCostCents` requires a safe integer `litres`, but `space = capacity - tankBefore` (tank values are 2-decimal) gives `fill`/`shortfall` fractions. With an empty yard and 199.5/200 L tank, a refuel of 10 L produces shortfall 0.5 → `RangeError` → `HARNESS_ERROR`. (D-02) |
| Pump path integer cents | fail | source-verified | `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` (pump branch) | `costCents = fill × (quote + 20)` is not rounded; a fractional `fill` can produce fractional cents passed to `postLedgerEntry`. Same root cause as D-02. |
| Burn uses undelivered price | fail | source-verified | `src/farmbench/engine/machinery.ts#deliveredFuelPriceCentsPerL`, `#fuelConsumptionPosting`; `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` | Tankless machine burn multiplies `burnLitres` by `deliveredFuelPriceCentsPerL(burnLitres, quote)`; that adds 15 c/L and applies the bulk tier to per-operation litres. (D-04) |
| Delivery is a one-time prepaid → inventory conversion | pass | source-verified | `src/farmbench/tools/registry/machinery-logistics.ts#scheduleFuelDelivery`; `src/farmbench/engine/machinery-system.ts#deliverDueFuel` | `scheduleFuelDelivery` posts `prepaid_expenses` vs `cash` and schedules a unique `fuel_delivery`; `deliverDueFuel` posts `inventory` vs `prepaid_expenses`, mints the lot once (duplicate-lot guard), and removes the scheduled row. |
| Alternative delivery path obeys the yard cap and grade | fail | source-verified | `src/farmbench/tools/registry/inputs.ts` (`order_input`); `src/farmbench/engine/input-market.ts#placeInputOrder`, `#deliverDueInputOrders` | Catalog supplier bulk discounts are applied, but no delivery fee and no 2,000 L cap are applied (fuel stock cap is 50,000 L), and the lot carries no `fuelGrade`. (D-05) |

## Operational trace

| Layer | Source symbol / record |
| --- | --- |
| Public tool | `refuel` (`machineId` absent = yard delivery; `machineId` present + shortfall = yard draw plus next-morning delivery); `order_input` alternative |
| Handler | `refuelToolEntry.invoke` → `orderYardFuel` / `scheduleFuelDelivery` / `refuelTank`; `order_input` → `placeInputOrder` |
| Mutation | `scheduled` `fuel_delivery` with `amountCents`, `quantity`, `inventoryLotId`, `dueYearIndex`, `dueDay`; `inventory` diesel lot; `ledger`; `finance.cashCents` |
| Tick / Night caller | `createMachinerySystem` calls `deliverDueFuel` each tick (morning only) in the `machinery` slot; `createSupplyShockSystem` runs `revalidateSupplyShockExposure` in the `supplyShocks` slot |
| Observation | `get_observation.fuel.pendingDeliveries`, `bulkTiers`, `deliveryFeeCentsPerL`, `quoteCentsPerL`; `structures` shows `fuel_tank` condition/capacity in `TANK_CAPACITY` refusals |
| Ledger effect | Order: debit `prepaid_expenses`, credit `cash`; receipt: debit `inventory`, credit `prepaid_expenses`; machine yard draw: debit `fuel_expense`, credit `inventory`; pump: debit `fuel_expense`, credit `cash` |
| Exact symbols | `src/farmbench/engine/fuel-pricing.ts#fuelBulkDiscountRate`, `#fuelDeliveryCostCents`, `#FUEL_BULK_DISCOUNT_TIERS`, `#FUEL_DELIVERY_FEE_CENTS_PER_L`; `src/farmbench/engine/machinery.ts#deliveredFuelPriceCentsPerL`, `#dieselQuoteCentsPerL`; `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`, `#orderYardFuel`, `#scheduleFuelDelivery` |
| Evidence class | source-verified |

## Gate decision

- **Executed:** a yard delivery posts exactly one prepaid cash expense and adds litres once under a unique `inventoryLotId`.
- **Effective:** the tier/fee composition is live for delivery; not effective for burn (D-04) or the alternative order path (D-05).
- **Settled:** scheduled delivery and inventory conversion reconcile at cost; NAV carries inventory at book value.

## Findings tied to this stage

- **D-02** (High) — fractional shortfall throws `HARNESS_ERROR`; pump cost not rounded.
- **D-04** (High) — burn priced with delivery fee and bulk tier.
- **D-07** (Medium) — catalog delivery fee and tier bands are not read by the refuel path.
- **D-05** (High) — `order_input` diesel delivery bypasses the yard cap, fee and grade.
