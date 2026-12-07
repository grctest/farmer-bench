# Stage 2: Quote and delivery

`fuelDeliveryCostCents` must price a `refuel` order, post its cost, and land
fuel on the right day and tank.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | `refuel` (machinery-logistics.ts:760-769) |
| Reachable | Pass | Handler at 770-1079; `orderYardFuel` at 806-807 |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Partial | Pricing works for integer litres, but fractional shortfall can throw (fuel-pricing.ts:46) |
| Observable | Pass | Returns `costCents`, `delivery`, `usableL` (1050-1079) |
| Settled | Pass | Delivery scheduled next morning (1027-1046) |
| Repeatable | Pass | Deterministic quote |

## Trace

- Tool/schema: `refuel` with `machineId`, `litres`, `source`, `grade`.
- Registration/availability: order 73, domain machinery, phase `M/A/E`.
- Handler: validates a positive safe-integer `litres` (773-776); clamps fill to
  tank space (860-862); pump path charges premium (863-936); yard path draws
  FIFO and schedules the shortfall (938-1047).
- Engine mutation: tank litres, inventory diesel, pending delivery.
- Scheduler/Night caller: delivery arrives on the next morning's clock.
- Persisted state/invariants: tank and pending delivery persisted.
- Observation/alert: `lowFuelReserve`, `delivery` object.
- Ledger/NAV: pump debits `fuel_expense`/credits cash (876-892); yard debits
  `fuel_expense`/credits inventory (1001-1017).
- Source symbols: `fuelDeliveryCostCents` in
  `src/farmbench/engine/fuel-pricing.ts`; `refuel` in
  `src/farmbench/tools/registry/machinery-logistics.ts`.
- Evidence class: source-verified.

## Notes

The caller rounds the resulting tank level to 2 decimals (897-904, 984-991), so
`tankBefore` and therefore `space`/`fill`/`shortfall` can be fractional. The
delivery quote requires a safe integer (fuel-pricing.ts:46). Recorded as 12-F1.
