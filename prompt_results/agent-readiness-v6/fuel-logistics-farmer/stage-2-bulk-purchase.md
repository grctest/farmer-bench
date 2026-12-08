# Stage 2 — Bulk tiers and purchase

Persona question: do yard delivery, machine fill and `order_input` use integer litres, the 500/1,000 L tiers, one quote, and reject caller prices?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `refuel` (`machinery-logistics.ts:764`), `order_input` (`inputs.ts:158`) |
| Reachable | Pass | cash/machine prerequisites |
| Executed | Pass (source-verified) | handlers dispatch yard, pump and input-order branches |
| Effective | Partial (F-82-3) | yard delivery floors the quote at 120 c/L (`fuel-pricing.ts:52`); burn uses `deliveredFuelPriceCentsPerL` (`machinery.ts:1276-1287`) and is not floored |
| Observable/recoverable | Pass | `VALIDATION_ERROR`, `TANK_FULL`, `INSUFFICIENT_FUNDS`, `UNKNOWN_ID`, `POWER_UNIT_REQUIRED` |
| Settled/durable | Partial | yard path posts prepaid; pump path uses second cash authority (F-82-2) |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** `refuel` takes `machineId`, `litres`, `source` (`yard|pump`), `grade` (`summer|winter`); with no `machineId` it orders yard diesel. `order_input` handles diesel via `placeInputOrder`.
- **Registration/availability:** one entry each, phase `M/A/E` (refuel).
- **Handler:** `refuel` invoke (`machinery-logistics.ts:770`); `orderYardFuel` (`:1247`); pump branch (`:863`).
- **Engine mutation:** `fuelBulkDiscountRate` (`fuel-pricing.ts:26`) gives 2% at 500 L and 5% at 1,000 L; `fuelDeliveryCostCents` (`:42`) adds the 15 c/L delivery fee and discount; `dieselQuoteCentsPerL` (`machinery.ts:1329`) is the shared catalog/shock/macro quote.
- **Scheduler/Night caller:** yard orders schedule next-morning `fuel_delivery`; `deliverDueFuel` (`machinery-system.ts:1079`) converts prepaid to inventory in the morning.
- **Persisted state/invariants:** integer-litres validation (`Number.isSafeInteger`); yard tank cap 2,000 L; prepaid expense → inventory.
- **Observation/alert:** result returns litres, cost, effective c/L, tank and usable litres.
- **Ledger/NAV:** yard path posts prepaid; pump path posts `fuel_expense`/`cash` then rewrites `finance.cashCents`.
- **Source symbols:** `refuel`, `orderYardFuel`, `fuelBulkDiscountRate`, `fuelDeliveryCostCents`, `dieselQuoteCentsPerL`.
- **Evidence class:** source-verified.

## Notes

Caller-supplied diesel prices are not accepted; the quote is engine-derived. F-82-3 documents the 120 c/L floor in `fuelDeliveryCostCents` (yard delivery only; burn is priced by `deliveredFuelPriceCentsPerL`, which does not use the floored helper); F-82-2 the pump cash authority (re-graded Low: the ledger/cash invariant prevents drift). Enhancement pass: NEW-01 notes that `grade: 'winter'` is silently dropped on the no-machine yard path (`machinery-logistics.ts:806-808,1312`).
