# Stage 4 — Delivery

Persona question: does a yard order schedule next-morning delivery, post prepaid expense, account for pending capacity, arrive once, create a lot, and protect against duplicates?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `refuel` yard branch |
| Reachable | Pass | cash and tank space |
| Executed | Pass (source-verified) | `deliverDueFuel` runs in the machinery Night/morning path (`machinery-system.ts:269,1079`) |
| Effective | Pass | prepaid → inventory lot on arrival |
| Observable/recoverable | Pass | `FUEL_DELIVERED` notice; due items retired |
| Settled/durable | Partial (F-82-2) | prepaid conversion is once-only by lot id; pump path not |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** `refuel` with no `machineId` → `orderYardFuel` (`machinery-logistics.ts:1247`).
- **Registration/availability:** one entry.
- **Handler:** computes delivery cost from shortfall/order litres (`:960`, `:1288`) and appends a `fuel_delivery` scheduled item with a `FUEL-` id and inventory lot id.
- **Engine mutation:** `deliverDueFuel` (`machinery-system.ts:1079`) runs only in the morning phase, selects due `fuel_delivery` items, and posts `inventory` debit / `prepaid_expenses` credit (`:1110-1127`), then appends the diesel lot (`:1128-1143`).
- **Scheduler/Night caller:** machinery system Night→morning (`createMachinerySystem`, `:259-269`).
- **Persisted state/invariants:** duplicate protection by existing `inventoryLotId` (`:1103-1108`); scheduled item removed after delivery.
- **Observation/alert:** `FUEL_DELIVERED` notice (`:1144-1154`).
- **Ledger/NAV:** prepaid expense converts once to inventory; both are NAV accounts.
- **Source symbols:** `orderYardFuel`, `deliverDueFuel`, `fuelDeliveryCostCents`.
- **Evidence class:** source-verified.

## Notes

The delivery's cost basis is `fuelDeliveryCostCents`, which floors the quote at 120 c/L (F-82-3). The pump premium (20 c/L) versus delivery fee (15 c/L) is visible in `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` (`machinery.ts:1295`) and `FUEL_DELIVERY_FEE_CENTS_PER_L` (`fuel-pricing.ts:23`).
