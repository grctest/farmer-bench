# Stage 2 - Quote and delivery

Prompt stage 2: does `fuelDeliveryCostCents` price a `refuel` order, post its
cost, and land fuel on the right day and tank?

## What works

- `fuelDeliveryCostCents` (`src/farmbench/engine/fuel-pricing.ts:42-58`) prices
  delivered diesel: base (macro/shock-aware quote or the 120 c/L fallback) plus
  the 15 c/L delivery fee, minus the bulk tier (5% at >= 1000 L, 2% at >= 500 L;
  `FUEL_BULK_DISCOUNT_TIERS`, `13-18`).
- Live callers: `refuel` (`tools/registry/machinery-logistics.ts:1052`),
  yard deliveries (`1310`, `1411`), grain drying (`engine/drying.ts:1053`),
  generator fuel (`engine/power-system.ts:377`), automation
  (`engine/automation-effects.ts:677`), storage tank fill
  (`tools/registry/storage.ts:672`) and infrastructure (`infrastructure.ts:761`).
- The `refuel` tool resolves the price from state (catalog diesel + shocks +
  market) via `dieselQuoteCentsPerL`, charges the delivery cost for the shortfall
  through `scheduleFuelDelivery`, and returns `quotedDeliveryCents`
  (`machinery-logistics.ts:1052-1090`, `1147-1205`).
- Fuel lands on the right tank: the fill is clamped to `fuelCapacityL`
  (`refuelTank`, `engine/machinery.ts:651-681`) and the machine's `fuelTankL`
  is rewritten (`machinery-logistics.ts:1098-1120`); a shortfall is scheduled as
  a next-morning delivery with `dueYearIndex`/`dueDay`
  (`scheduleFuelDelivery`, `1150-1170`), refused when it falls outside the
  horizon (`1131-1145`).
- Winter-grade handling is state-derived: the grade comes from the drawn lots,
  never the caller label (`1082-1096`), and a full tank can still be winter-
  swapped (`937-952`).

## What is broken or missing

- **The yard refuel posts the diesel's book value as an expense immediately**
  (`fuel_expense`/`inventory`, `machinery-logistics.ts:1122-1145`) while the
  burn pass posts the same litres again (FR-01). The *quote* is right; the
  *charge* is duplicated downstream.
- **A shortfall delivery does not fill the machine.** The tool fills only from
  yard stock now and schedules the rest for next morning
  (`1150-1170`); the machine keeps its current tank until the delivery arrives.
  That is honest, but the result data does not say the tank is still short
  beyond `delivery`.
- No other gap: prices come from state, not the caller, and the tank clamp is
  the shared helper rather than an inline duplicate.

## Fix

- Settle fuel once: either expense at refuel and make the burn posting a
  no-op, or (better) treat the machine tank as an asset and expense only on
  burn (FR-01).
- Add `tankAfterDeliveryL`/`effectiveDeliveryDay` to the refuel result so the
  agent knows when the shortfall actually lands.
