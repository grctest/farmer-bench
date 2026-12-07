# Stage 7: Economy

Careful bulk buying and reserve management should lower real cost and change
throughput.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Bulk tiers published (fuel-pricing.ts:15-18) |
| Reachable | Pass | `fuelBulkDiscountRate` used by delivery cost and burn price |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | 2% at 500 L, 5% at 1,000 L (26-34) |
| Observable | Pass | Quote returns `costCents` and `effectiveCentsPerL` |
| Settled | Pass | Discount applied in the posted price |
| Repeatable | Pass | Deterministic |

## Trace

- Tool/schema: `refuel`, `refuel_generator`.
- Registration/availability: machinery/infrastructure registries.
- Handler: `fuelDeliveryCostCents` (fuel-pricing.ts:42-55);
  `deliveredFuelPriceCentsPerL` (machinery.ts:1276-1287).
- Engine mutation: lower cost per litre at larger integer deliveries.
- Scheduler/Night caller: burn price uses the same tier function.
- Persisted state/invariants: none.
- Observation/alert: quote fields.
- Ledger/NAV: lower `fuel_expense` for the same litres.
- Source symbol: `fuelBulkDiscountRate` in
  `src/farmbench/engine/fuel-pricing.ts`.
- Evidence class: source-verified.

## Notes

Throughput changes because a dry tank pauses work and refuses activation
(stage 5), so reserve management affects whether orders run. The audit could
not measure the economic magnitude without a runtime probe.
