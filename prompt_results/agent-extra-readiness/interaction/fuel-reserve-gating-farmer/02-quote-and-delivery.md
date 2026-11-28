# Stage 2 — Quote and delivery

**Status: PARTIAL.** Yard deliveries use the published quoter; pump refuel bypasses it.
*Evidence: source-verified + runtime-probed.*

`src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` charges
`litres*(base+fee)` less the single applicable bulk tier (1000 L → 5%, 500 L → 2%);
`DIESEL_PRICE_CENTS_PER_L=120`, fee 15. Live callers:
`tools/registry/machinery-logistics.ts:683,910,1011`, `automation-effects.ts:438`,
`power-system.ts:246`, `infrastructure.ts:673`. Seed-1 probe:
`fuelDeliveryCostCents(60,120)=8100¢`, `(120,120)=16200¢` (below the 500 L tier).
*source-verified + runtime-probed.*

Gap (MEDIUM): the pump path prices inline at
`machinery-logistics.ts:586-588` — `fill * (dieselCentsPerL +
ELEVATOR_PUMP_PREMIUM_CENTS_PER_L)` — so its charge is not the published delivered-fuel
quote. **Fix:** call `fuelDeliveryCostCents(fill, dieselCentsPerL)` for the pump path and
add the pump premium as a separate labelled line item.
