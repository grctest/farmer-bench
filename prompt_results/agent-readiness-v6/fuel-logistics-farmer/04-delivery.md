# Stage 4 — Delivery

Trace the next-morning `fuel_delivery`: prepaid posting, pending-capacity
accounting, Morning arrival, lot creation, duplicate protection, and pump vs
delivery economics.

## Evidence matrix

| Gate | Finding | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | `refuel` without `machineId` schedules a `fuel_delivery`; response includes `delivery` (`id`, `dueDay`, `dueYearIndex`, `litres`, `costCents`, `discountRate`, `discountCents`); `observation.fuel.pendingDeliveries` lists the same item | `src/farmbench/tools/registry/machinery-logistics.ts#orderYardFuel`, `#scheduleFuelDelivery`; `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Reachable | `refuel` is `M/A/E`. A day-365 order is refused with `LIMIT_REACHED` by `deliveryOutsideHorizon` (dueYearIndex rolls to `yearIndex + 1`). Cash check rejects with `INSUFFICIENT_FUNDS` before posting. | `#deliveryOutsideHorizon`; `#orderYardFuel` | source-verified |
| Executed | `scheduleFuelDelivery` uses `nextMorning`, posts `prepaid_expenses` debit / `cash` credit via `postLedgerEntry`, and appends a `scheduled` item with `kind: 'fuel_delivery'`, `inventoryLotId`, `dueYearIndex`, `dueDay`. On Morning, `deliverDueFuel` is the first action in `createMachinerySystem`: it settles due items, debits `inventory`, credits `prepaid_expenses`, and creates the diesel lot. | `#scheduleFuelDelivery`; `src/farmbench/engine/machinery-system.ts#deliverDueFuel`; `#createMachinerySystem` | source-verified |
| Effective | Delivered lot is stamped `storageStructureId: 'fuel_tank'` and `fuelGrade: 'summer'`; `valueCents = amountCents`. It is therefore drawable by `refuel` (unlike `order_input` diesel — see F-02). Arrival emits `FUEL_DELIVERED` notice. | `deliverDueFuel` | source-verified |
| Observable | `pendingDeliveries` (observation) shows due date, quantity, unit, amount, supplier, lot id. `get_observation` is `*`. Notice `FUEL_DELIVERED`. | `src/farmbench/engine/observe.ts`; `deliverDueFuel` | source-verified |
| Settled / durable | Prepaid expense is converted to inventory exactly once on arrival; scheduled item removed in the same write. `deliverDueFuel` dedupes by existing `inventoryLotId`: if the lot already exists it removes the scheduled item and continues. | `deliverDueFuel` | source-verified |
| Repeatable | `uniqueNoticeId` keys `FUEL-<machineId>-<ticks>` and `FUEL-LOT-<ticks>-<machineId>` against `scheduled`/`inventory`, so a same-tick repeat gets a distinct id. | `#scheduleFuelDelivery` | source-verified |

## Duplicate-delivery protection

- `deliverDueFuel` (the `refuel` path) checks
  `next.inventory.some(lot => lot.id === order.inventoryLotId)`; if true it
  removes the scheduled item without minting a second lot or double-crediting
  prepaid expenses. Good.
- `deliverDueInputOrders` (`src/farmbench/engine/input-market.ts`, used by
  `order_input` diesel) instead **throws** `TypeError` when the lot exists. That
  is an asymmetry; see `findings-and-fixes.md` F-08.

## Pump vs delivery economics

| Path | Per-litre basis | Fee/discount |
|---|---|---|
| `refuel` yard delivery | `dieselQuoteCentsPerL` (catalog 120, shock multiplier, macro) | +15 c/L fee; −2% at 500 L, −5% at 1,000 L; no bulk fee floor |
| `refuel` pump | `dieselQuoteCentsPerL` | +20 c/L premium; no tier |
| `order_input` diesel | same base quote | no 15 c/L fee; 500/1,000 L tiers via `fuel_terminal` supplier; **not stamped burnable** |

The delivery path is the cheapest burnable route at 500 L+ (15 c/L fee less 2–5%
tier on the gross incl. fee); the pump exists for immediate top-up at +20 c/L.
Delivery incurs a one-day stockout delay; a dry tank pauses the order that day.

## Verdict for this stage

**Fully functional** for the `refuel` `fuel_delivery` loop (source-verified).
The parallel `order_input` delivery loses `fuelGrade` and has a crash-on-replay
duplicate path, which breaks diesel stock cover through that route.

### Post-remediation status (2026-12-31)

**Fully functional.** `deliverDueInputOrders` now stamps diesel lots with
`fuel_tank` + `summer` (F-02) and dedupes an existing lot with an
`INPUT_DELIVERY_DUPLICATE` notice instead of throwing (F-09); `fuel_delivery`
scheduled rows are validated by `assertScheduledItems` (F-12).
