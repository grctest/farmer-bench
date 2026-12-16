# Stage 4 — Delivery

**Verdict: partially functional.** Scheduling, prepaid posting, pending-capacity accounting and duplicate protection are real; the delivered lot cannot be used for a machine draw and the cash mirror is written twice.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `refuel` without `machineId` schedules a yard delivery; `order_input` diesel schedules an input delivery | source-verified |
| Reachable | pass | `deliveryOutsideHorizon` refuses a day-365 order (`LIMIT_REACHED`) instead of leaking prepaid cash into year 2 | source-verified |
| Executed | pass | `scheduleFuelDelivery` creates a `fuel_delivery` scheduled item; `deliverDueFuel` runs in the morning phase | source-verified |
| Effective | partial | arrival creates an inventory lot and converts prepaid → inventory once; the lot has no `fuelGrade`, so it cannot fuel a machine (FL-1) | source-verified |
| Observable | pass | `FUEL_DELIVERED` notice; `delivery` data block returns id, due day/year, litres, cost, discount |
| Settled/durable | partial | ledger posting is correct, but `finance.cashCents` is also decremented by hand (FL-3) | source-verified |
| Repeatable | partial | duplicate protection removes a scheduled item whose `inventoryLotId` already exists without double-posting; but repeat deliveries accumulate undrawable lots | source-verified |

## Trace

- Tool/action: `refuel` (`machineId` absent or shortfall), `order_input` (`productId: 'diesel'`).
- Handler: `scheduleFuelDelivery` (machinery-logistics.ts:1278), `deliverDueFuel` (machinery-system.ts:1116).
- Engine mutation: append to `scheduled`; on arrival append diesel lot, remove scheduled item, append notice.
- Scheduler/Night: `createMachinerySystem` calls `deliverDueFuel` in the morning phase (machinery-system.ts:266).
- Persisted state: `scheduled[]` (`id`, `dueDay`, `dueYearIndex`, `kind`, `amountCents`, `productId`, `quantity`, `unit`, `inventoryLotId`, `supplierId`).
- Observation/alert: `FUEL_DELIVERED` notice; capacity rejection lists on-hand/incoming.
- Ledger/NAV: prepaid expense asset until arrival, then inventory asset; both posted once via ledger.
- Exact symbols: `scheduleFuelDelivery`, `deliverDueFuel`, `nextMorning`, `deliveryOutsideHorizon`.

## Notes

- Once-only conversion is enforced two ways: the scheduled item is removed on arrival, and an existing lot id short-circuits to removal.
- `deliverDueFuel` filters `item.id.startsWith('FUEL-')`; ids come from `uniqueNoticeId('FUEL-…', state.scheduled)`, so collisions are avoided.
- FL-3: `scheduleFuelDelivery` posts a ledger entry crediting `cash` and then also writes `finance.cashCents - costCents`; if the ledger balance is ever re-derived the cash mirror double-counts.
