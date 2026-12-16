# Stage 2 — Bulk tiers and purchase

**Verdict: partially functional.** Tier arithmetic and integer litres are correct, and the canonical quote is shared, but two purchase paths price tiers from different authorities and the caller cannot see a shock-rationed fill coming.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `refuelToolEntry` (`name: 'refuel'`, `domain: 'machinery'`, `action: 'refuel'`, `phase: 'M/A/E'`) in `src/farmbench/tools/registry/machinery-logistics.ts:822`; `order_input` in `inputsToolEntries` | source-verified |
| Reachable | pass | no extra prerequisite; `machineId` optional, `litres` required positive safe integer | source-verified |
| Executed | pass | `refuelToolEntry.tool.invoke` branches into `orderYardFuel` (no machine) and the yard/pump machine branches | source-verified |
| Effective | partial | `FUEL_BULK_DISCOUNT_TIERS` = 1,000 L→5%, 500 L→2% applied by `fuelBulkDiscountRate`/`fuelDeliveryCostCents`; `order_input` diesel applies supplier `bulk_discounts` + shock rationing + macro, a separate tier authority | source-verified |
| Observable | partial | refuel returns `discountRate`, `discountCents`, `delivery`; `orderYardFuel` also returns `grade: 'summer'` and `litres: 0` (FL-7) | source-verified |
| Settled/durable | partial | delivery prepaid through one ledger posting plus a direct cash write (FL-3) | source-verified |

## Trace

- Tool/action/schema: `refuel` — args `machineId?`, `litres` (integer > 0), `source?` (`yard`|`pump`), `grade?` (echo-only for yard; purchase choice for pump). `order_input` takes product/quantity/supplier.
- Registration/availability: single entry each; refuel is provider-visible and phase M/A/E.
- Handler: `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`.
- Price source: `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` (catalog base → supply-shock multiplier → macro coupling). Used by `refuel`, `postWorkOrderCosts` and `placeInputOrder`'s own quote path.
- Tier math: `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`, `#fuelBulkDiscountRate`, `#fuelDeliveryCostCents`.
- Engine mutation: `orderYardFuel` → `scheduleFuelDelivery` (scheduled item, prepaid ledger posting, cash decrement).
- Scheduler/Night: `deliverDueFuel` in the morning phase (`machinery-system.ts:1116`).
- Persisted state: `scheduled[]` entry `kind: 'fuel_delivery'`, `quantity`, `amountCents`, `inventoryLotId`; `inventory` lot on arrival.
- Observation/alert: refuel result data; `FUEL_DELIVERED` notice on arrival.
- Ledger/NAV: debit `prepaid_expenses`, credit `cash`; arrival debits `inventory`, credits `prepaid_expenses`.
- Evidence class: source-verified.

## Notes

- Integer litres are enforced (`Number.isSafeInteger(litres) && litres > 0`), and a caller `grade` is never trusted for a yard draw; it is echoed in `ignoredArgs` and the grade comes from the drawn lots.
- Two tier authorities exist: hard-coded yard-delivery tiers in `fuel-pricing.ts` versus catalog supplier `bulk_discounts` used by `placeInputOrder` (input-market.ts:670). This is a Low parity drift, not a blocker.
