# Stage 3 — Bulk fuel

Trace `refuel` with and without `machineId`, `source=yard|pump`,
`grade=summer|winter`: bulk tiers, 2,000 L yard capacity, reserve floor,
delivery, cash posting, machine-tank limits.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `refuelToolEntry` (`machinery-logistics.ts:761`), registered at `registry/machinery.ts:2004` |
| Reachable | Pass (source) | Phase `M/A/E`; yard restock requires no machine |
| Executed | Pass (source) | Handler branch `machineId.length === 0` → `orderYardFuel` (`machinery-logistics.ts:806`) |
| Effective | Pass (source) | Bulk tiers applied by `fuelBulkDiscountRate` (`fuel-pricing.ts:26`) |
| Observable/recoverable | Pass (source) | `TANK_FULL`, `POWER_UNIT_REQUIRED`, `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR` for source/grade |
| Settled/durable | Pass (source) | Cash posting and next-morning delivery |
| Repeatable/economical | Not re-probed | Tier economics not measured |

## Trace

- **Tool/schema.** `machineId`, `litres` (positive safe integer), `source`
  (`yard|pump`), `grade` (`summer|winter`) (`machinery-logistics.ts:770-792`).
- **Registration/availability.** `refuelToolEntry`; no invented `buy_fuel` tool
  exists (`registry/machinery.ts` registers `refuelToolEntry` only).
- **Handler.** Yard restock when no `machineId` (`machinery-logistics.ts:806`);
  otherwise machine tank with `TANK_FULL`/winter-swap handling (852-862), pump
  premium (`ELEVATOR_PUMP_PREMIUM_CENTS_PER_L`, 865) and implement refusal
  `POWER_UNIT_REQUIRED` (832).
- **Engine mutation.** `refuelTank` clamps to capacity (`machinery.ts:598`);
  `dieselQuoteCentsPerL` is the one shared quote (`machinery.ts:1329`).
- **Scheduler/Night caller.** Fuel delivery scheduled and settled by markets/
  machinery systems; burn via `machineFuelBurnL`.
- **Persisted state/invariants.** Yard tank ≤ 2000 L (`YARD_TANK_CAPACITY_L`),
  machine tank ≤ capacity; reserve floor 5 L (`FUEL_TANK_RESERVE_L`).
- **Observation/alert.** Reserve-low notice (`machinery-system.ts:2299`).
- **Ledger/NAV.** Cash posting through the ledger; fuel lot value in inventory.
- **Source symbols.** `FUEL_BULK_DISCOUNT_TIERS` (`fuel-pricing.ts:15`),
  `fuelBulkDiscountRate` (26), `fuelDeliveryCostCents` (42),
  `dieselQuoteCentsPerL` (`machinery.ts:1329`), `refuelTank` (598),
  `YARD_TANK_CAPACITY_L` (1292), `FUEL_TANK_RESERVE_L` (1298),
  `defaultFuelCapacityL` (1440).
- **Evidence class.** source-verified.

## Notes

Bulk tiers are 2% at 500 L and 5% at 1,000 L (`fuel-pricing.ts:15-18`) and are
applied inside `fuelDeliveryCostCents`. Litres are validated as safe integers;
capacity and reserve are clamped. Stage verdict: **implemented, runtime not
re-probed.**
