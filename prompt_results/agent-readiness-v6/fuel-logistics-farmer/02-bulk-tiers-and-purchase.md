# Stage 2 - Bulk tiers and purchase

Source-only: no probe. Claims **source-verified**.

Tool: `refuel` (`src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`, order 73, machinery domain, `M/A/E`); `order_input` (`inputs.ts`).

| Check | Source-verified behaviour |
| --- | --- |
| Integer litres | `!Number.isSafeInteger(litres) || litres <= 0` -> `VALIDATION_ERROR`. |
| Yard restock (`machineId` absent) | `orderYardFuel`: capacity check includes incoming; cost `fuelDeliveryCostCents(litres, dieselCentsPerL)`; schedules a next-morning delivery and posts prepaid/cash. |
| Machine fill (`machineId`) | Draws existing yard lots FIFO; schedules delivery for any shortfall; machine tank capped at `fuelCapacityL`. |
| 500 L / 1,000 L tiers | `FUEL_BULK_DISCOUNT_TIERS` = 1,000 L -> 5%, 500 L -> 2%, no stacking (`fuelBulkDiscountRate` returns the first match, largest first). |
| Delivery fee | `FUEL_DELIVERY_FEE_CENTS_PER_L` 15 cents/L, added before the discount. |
| Catalog/macro/shock quote | `dieselQuoteCentsPerL({catalogProduct, supplyShocks, market, yearIndex, day})` - catalog base, fuel shock multiplier floored at 1, macro commodity move. Used by `refuel`, `postWorkOrderCosts`, `mix_tmr`. |
| Caller price rejection | No tool argument sets a diesel price; machine `grade` is echoed as ignored for yard stock. |
| Canonical price owner | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` with `fuel-pricing.ts` constants. |

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective partial (delivered lots are unusable - FG-1), Observable pass, Settled pass (prepaid expense then inventory), Repeatable pass.

Two purchase paths disagree on rationing (FG-2) and `order_input` diesel lots also arrive ungraded (FG-1).

Stage verdict: **partially functional**.
