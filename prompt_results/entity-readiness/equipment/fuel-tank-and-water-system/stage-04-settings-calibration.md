# Stage 4 - Settings and calibration

Verdict: **Fully functional** (source-verified). Finding FS-05 (Low).

## Claim under test

Buying settings are delivery size, bulk tier and delivery time; water settings are the heated trough and rotation schedule. The 120c/L base, 15c/L delivery, 2%@500 L and 5%@1000 L, +20c/L elevator premium and next-morning scheduling must be applied by a live quote/delivery path rather than documented constants; the 5 L reserve cannot be consumed by a caller; a caller cannot self-assign a bulk discount for a small order.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Base | `DIESEL_PRICE_CENTS_PER_L` 120 (`fuel-pricing.ts` 21), catalog-aware in `dieselQuoteCentsPerL` | source-verified |
| Delivery fee | `FUEL_DELIVERY_FEE_CENTS_PER_L` 15 (23) | source-verified |
| Bulk tiers | `FUEL_BULK_DISCOUNT_TIERS` 15-19 (1000 -> 5%, 500 -> 2%), applied by `fuelBulkDiscountRate` and `fuelDeliveryCostCents` | source-verified |
| Elevator premium | 20c/L at the pump source only | source-verified |
| Next morning | `nextMorning(yearIndex, day)` (`machinery-logistics.ts` 1233-1241) stamps the scheduled item; `deliverDueFuel` runs at Morning (machinery-system.ts 1142-1155) | source-verified |
| Reserve cannot be consumed | `fuelBurnAgainstReserve` clamps the burn to `tank - 5` | source-verified |
| No caller discount | The tier is computed from the litres actually delivered; caller price keys are ignored/echoed | source-verified |
| Heated trough / rotation | `manage_water_ops` actions add heated troughs (cost posted) and `checkStockWater` records freeze exposure; rotation avoids a frozen paddock water point (`grazing.ts` 470, 560) | source-verified |

## FS-05 (Low): the "diesel quote" tool surface omits the delivered-price composition

`dieselQuoteCentsPerL` returns only the base/shock/macro price; the 15c/L fee and bulk tiers are applied later by `fuelDeliveryCostCents`. An agent reading the quote alone sees 120c/L and cannot see the delivered 135c/L (before tier) or the tier it will get. The figures are all live, but the published quote is incomplete.

Fix: publish a composed `deliveredCentsPerL` (base + fee - tier) alongside the base in the refuel/status output. Positive regression: a 1,000 L order reports `120+15 = 135`, then the 5% discount. Negative: a 100 L order reports no discount.

## Notes

- All five price elements are applied by live code, not documentation.
