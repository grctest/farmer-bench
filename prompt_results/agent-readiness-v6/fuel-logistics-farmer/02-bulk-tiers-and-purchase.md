# Stage 2 — Bulk tiers and purchase

Trace `refuel` (yard delivery and machine fill) and `order_input` (diesel),
including tiers, fees, quote sources, and caller-price handling.

## Public tool surface

| Tool | Phase | Schema (relevant keys) | Code path |
|---|---|---|---|
| `refuel` | `M/A/E` | generated schema accepts `machineId`/`machine_id`, `litres`, `source` (`yard`\|`pump`), `grade` | `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` (order 73) |
| `order_input` | `M/A/E` | generated schema accepts `product`/`item`, `quantity`/`qty`, `supplier`, seed/option keys | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (order 51) |

- No `available`/`prerequisite` predicate on either; both are always in the
  phase index when the phase matches (`M/A/E`), including opening day.
- Registry uniqueness: `TOOL_BY_NAME` throws on duplicates; only one `refuel`
  and one `order_input` exist (`src/farmbench/tools/registry.ts`).
- `refuel` has no `provided` price argument. `order_input` has no price
  argument in its declared schema (unknown properties are rejected by the
  closed schema).

## Evidence matrix

| Gate | Finding | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | `refuel` is one registry entry at order 73, `domain: 'machinery'`, `phase: 'M/A/E'`. Generated schema admits `machineId`, `litres`, `source`, `grade` and the `machine_id` alias. `order_input` admits `product`/`quantity`/`supplier`. | `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`; `src/farmbench/tools/input-schema-fallbacks.json` (`refuel`, `order_input` keys); `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | source-verified |
| Reachable | Both `M/A/E`; no state gate. A zero/negative litre request is rejected in the handler (`VALIDATION_ERROR`), and an unknown `source`/`grade` is rejected. | `refuelToolEntry.invoke`; `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Executed | `refuel` takes `dieselCentsPerL = dieselQuoteCentsPerL({catalogProduct, supplyShocks, market, …})`; yard without `machineId` → `orderYardFuel` → `scheduleFuelDelivery`; machine fill → `source: 'pump'` buys fresh at quote + 20c/L, `source: 'yard'` draws FIFO via `consumeDiesel` and schedules delivery for shortfall. | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`; `src/farmbench/tools/registry/machinery-logistics.ts#orderYardFuel`, `#scheduleFuelDelivery`, `#consumeDiesel` | source-verified |
| Effective | Tiers: `500` L → `2%`, `1000` L → `5%` (`fuelBulkDiscountRate`); delivery fee `15` c/L (`FUEL_DELIVERY_FEE_CENTS_PER_L`); pump premium `20` c/L (`ELEVATOR_PUMP_PREMIUM_CENTS_PER_L`); delivered cost `fuelDeliveryCostCents` = `(base+15)*L*(1-tier)` with `base = max(120, dieselCentsPerL)`. `order_input` diesel uses `placeInputOrder` with supplier bulk discounts `{500:200bp, 1000:500bp}` and **no** 15 c/L fee. | `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`, `#fuelBulkDiscountRate`, `#fuelDeliveryCostCents`; `src/farmbench/engine/input-market.ts#placeInputOrder`; `src/farmbench/catalog/data/products/manifest.json#fuel_terminal` | source-verified |
| Observable | Result data exposes `litres`, `costCents`, `discountRate`, `discountCents`, `delivery`, `quotedDeliveryCents`, `effectiveCentsPerL`, `ledgerPostingId`, `fuelReserveL`, `usableL`, `grade`, `winterDiesel`, `ignoredArgs`. `order_input` returns `etaTick`, `priceMultiplier`, `priceShockApplied`, `rationingPct`, `fulfilledQuantity`. | `refuelToolEntry.invoke`; `src/farmbench/engine/input-market.ts#placeInputOrder` | source-verified |
| Settled / durable | Yard delivery posts `prepaid_expenses` debit / `cash` credit through `postLedgerEntry`; pump posts `fuel_expense` debit / `cash` credit; yard draw posts `fuel_expense` debit / `inventory` credit at consumed book value. Persisted `scheduled` item is the source of truth until Morning delivery. | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `scheduleFuelDelivery`; `refuelToolEntry` | source-verified |
| Repeatable | Successive refuels create distinct `FUEL-*`/`FUEL-LOT-*` ids via `uniqueNoticeId`; second identical calls post again (purchase is intentionally not idempotent). | `uniqueNoticeId`; `scheduleFuelDelivery` | source-verified |

## Caller-price / authority checks

- `refuel` has no price input; `grade` is a request label:
  - `source: 'pump'` uses the caller grade to pick the pump blend (winter gets
    `winterDiesel: true` and clears `coldStartRiskPct`),
  - `source: 'yard'` echoes `grade` in `ignoredArgs` and settles grade from the
    drawn lots (`persistedFuelGrade`); an ungraded lot refuses with
    `VALIDATION_ERROR`.
- `order_input` rejects an unknown `product`/`supplier`; `placeInputOrder`
  computes `unitPriceCents` from the catalog, shock multiplier, macro coupling
  and supplier standing (never a caller number).

## Source-verified mismatch

- **`order_input` diesel is cheaper than `refuel` yard delivery and does not
  stamp a fuel grade.** `placeInputOrder` has no `FUEL_DELIVERY_FEE_CENTS_PER_L`
  add-on and `deliverDueInputOrders` (`src/farmbench/engine/input-market.ts`)
  creates the delivered lot without `fuelGrade`. `refuel` refuses any ungraded
  drawn lot (`ungraded` check). Net effect: the shock-compliant diesel order path
  strands the fuel for the refuel loop. See `findings-and-fixes.md` F-02.

## Verdict for this stage

**Partially functional** (source-verified). Bulk tiers, delivery fee, pump
premium, shock/macro quote and caller-label rejection are present on `refuel`;
the parallel `order_input` diesel path diverges in fee and lot stamping, so the
two purchase routes do not produce interchangeable, burnable fuel.

### Post-remediation status (2026-12-31)

**Fully functional.** `refuel` now honours supply-shock rationing on the yard
and pump paths (F-01), settles cash from the ledger (F-03), and
`deliverDueInputOrders` stamps delivered diesel `fuel_tank` + `summer` so the
`order_input` path is burnable (F-02). `fuelDeliveryCostCents` no longer floors
below 120 c/L (F-10).
