# Stage 2 - Delivery pricing

`fuelBulkDiscountRate` and `fuelDeliveryCostCents` must apply only to delivered volume and must not reduce the price below the published floor.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Tier is a function of litres | Pass | source-verified | `src/farmbench/engine/fuel-pricing.ts#fuelBulkDiscountRate:26-34`; invalid litres throw |
| Floor is enforced on delivered cost | Pass | source-verified | `fuel-pricing.ts#fuelDeliveryCostCents:42-55` uses `Math.max(DIESEL_PRICE_CENTS_PER_L, dieselCentsPerL)`, so a sub-floor quote cannot lower a delivery |
| Discount is applied to the delivered gross | Pass | source-verified | `gross = litres * (base + FUEL_DELIVERY_FEE_CENTS_PER_L)`, then `gross - round(gross * rate)` (`fuel-pricing.ts:52-54`) |
| Same basis on the burn path | **Fail** | source-verified | `src/farmbench/engine/machinery.ts#deliveredFuelPriceCentsPerL:1439-1450` has no floor and applies the delivery fee plus the bulk tier to consumption; `fuelConsumptionPosting` uses it (`machinery.ts:1400-1436`) |
| Delivered volume is a safe integer | **Fail** | source-verified | The shortfall can be fractional (`space = capacity - tankBefore`, `machinery-logistics.ts:932-950`, `1034`), and `fuelDeliveryCostCents` throws on non-integer litres (`fuel-pricing.ts:46-48`) |
| Tiers cannot be gamed by splitting | Pass (bounded) | source-verified | Each delivery is priced on its own litres; the yard cap (2,000 L) and the per-order schedule bound the benefit |
| Shock price is folded in before delivery | Pass | source-verified | `dieselQuoteCentsPerL` applies active shocks and macro coupling (`machinery.ts:1492-1523`) before `fuelDeliveryCostCents` (`machinery-logistics.ts:1052`, `1411`) |

## Full trace

- **Public tool:** `refuel` (`machinery-logistics.ts:828-1208`), `order_input` for bulk diesel.
- **Handler:** `refuel` invoke; `orderYardFuel` (`machinery-logistics.ts:1370-1445`); `scheduleFuelDelivery` (`:1288-1367`).
- **Mutation:** `scheduled[]` gains `fuel_delivery`; `prepaid_expenses`/`cash` posting (`machinery-logistics.ts:1320-1355`).
- **Night caller:** `deliverDueFuel` (`src/farmbench/engine/machinery-system.ts:1146-1220`).
- **Observation:** delivery data (`litres`, `costCents`, `discountRate`, `discountCents`) in the `refuel` result (`machinery-logistics.ts:1429-1444`, `1172-1205`).
- **Ledger effect:** `prepaid_expenses` debit / `cash` credit at order; `inventory` debit / `prepaid_expenses` credit at delivery (`machinery-system.ts:1178-1195`).
- **Source symbols:** `fuelBulkDiscountRate`, `fuelDeliveryCostCents`, `deliveredFuelPriceCentsPerL`, `dieselQuoteCentsPerL`.
- **Evidence class:** source-verified.

## Analysis

For a pure delivery, the pricing is well bounded: volume sets the tier and a `Math.max` floor keeps a shock-depressed quote from undercutting the published base. Two defects spoil the picture. A fractional tank level produces a fractional shortfall, and the integer guard in `fuelDeliveryCostCents` throws instead of rounding - an ordinary refuel becomes `HARNESS_ERROR`. And the burn path reuses the delivery formula, adding a delivery fee that was never incurred and granting the bulk tier to consumption.

## Stage findings

- **D-02 (High):** fractional shortfall throws in delivery pricing.
- **D-04 (Medium):** burn is priced on the delivered basis with a tier that belongs to deliveries.
