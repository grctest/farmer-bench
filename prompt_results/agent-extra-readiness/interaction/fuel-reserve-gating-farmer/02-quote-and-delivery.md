# 02 — Quote and delivery

**Stage goal:** `fuelDeliveryCostCents` prices a `refuel` order, posts its cost,
and lands the fuel on the right day in the right tank.

## What works

`refuel` (`src/farmbench/tools/registry/machinery-logistics.ts:774`) is the one
tool entry for both the yard order and the machine draw, and both paths use the
shared quote.

1. **Quote = published formula.** For a yard order (`refuel` with no
   `machineId`, `orderYardFuel` at `machinery-logistics.ts:1318`):
   - 100 L → `13500 c` (135.00 c/L, no discount) — `probe-02`
   - 500 L → `66150 c` (132.30 c/L, 2% = 1350 c) — `probe-02`
   - 1000 L → `128250 c` (128.25 c/L, 5% = 6750 c) — `probe-02`
   - matches `fuelDeliveryCostCents(litres, 120)`:
     `litres × (120 + 15) × (1 - tier)` (`fuel-pricing.ts:42`).
2. **Ledger posting matches the quote exactly.** The yard order debits
   `prepaid_expenses` and credits `cash` for the same `costCents`
   (`probe-02`: `POST-000002`, 13500/66150/128250 respectively).
3. **Arrival lands on the right day.** The scheduled record carries
   `dueDay = day + 1` (`nextMorning`), and after the morning tick the diesel lot
   appears with `quantity = ordered` and `valueCents = amountCents`:
   - `FUEL-LOT-0-YARD` 100 L / 13500 c arrives on day 2 morning,
   - `FUEL-YARD-0` is removed from `scheduled`,
   - a `FUEL_DELIVERED` notice is published (`probe-02`).
   The arrival posting is `inventory` debit / `prepaid_expenses` credit
   (`machinery-system.ts:1198#deliverDueFuel`, `probe-04` `POST-000009`).
4. **Right tank.** The lot carries `storageStructureId: 'fuel_tank'` and the
   yard ceiling is enforced: with 1000 L on hand, a 1000 L order fills to 2000 L
   (`OK`) and a further 1 L order is refused `TANK_CAPACITY`
   (`probe-05`; `machinery-logistics.ts:1354`).
5. **Pump is separate and exact.** `source: 'pump'` charges
   `quote + 20 c/L` and debits `fuel_expense` / `cash` — 100 L at 140 c/L =
   14000 c (`probe-02`).
6. **Machine draw from yard stock** debits `fuel_expense` / `inventory` at the
   lot's FIFO book value (`probe-03`: 100 L → 12000 c at 120 c/L; `probe-04`:
   same).
7. **Fill clamp.** A 300 L request into an empty 250 L tank returns
   `litres: 250` and `fuelTankL: 250`; the clamp is the shared `refuelTank`
   helper (`probe-05`, `machinery-logistics.ts:929`).
8. **Day-365 horizon guard.** A delivery that would fall into year 2 is refused
   `LIMIT_REACHED` (`deliveryOutsideHorizon`, `machinery-logistics.ts:1214`).

## What is broken or missing

- **F2 — a machine `refuel` with an empty yard returns `OK` while delivering
  0 L.** In `probe-02`, with all diesel lots removed and
  `row_crop_tractor_150` at 0 L, `refuel {machineId, litres: 100, source:'yard'}`
  returned `code: 'OK'`, `litres: 0`, `fuelTankL: 0`, `usableL: 0`, and only
  scheduled a next-morning delivery to the yard. An agent that reads only the
  code sees success and will be refused `FUEL_EMPTY` on the next `activate`.
  The data does carry `delivery` and `litres: 0`, so it is recoverable, but the
  code is misleading; the delivery also does **not** auto-fill the machine, so a
  second `refuel` is required next day.
- **F3 / F8 relate to the delivery quote** — see [findings-and-fixes.md](findings-and-fixes.md).
- The observation quote (`v6.fuel.quoteCentsPerL`) is computed **without** the
  catalog diesel row (`observe.ts:413`), so the published quote is the 120 c/L
  fallback even if the catalog base changes. Today the catalog base is 120
  (`catalog/data/products/fuel.json`), so the written numbers agree.
- Delivery is prepaid immediately but arrives next morning; there is no
  "deliver now" or "pending delivery litres" field on `get_machinery_status`
  (only in `v6.fuel.pendingDeliveries`), so `get_machinery_status` alone cannot
  explain why a tank remains empty after an `OK` refuel.

## Fixes

- Return a non-`OK` code (e.g. `FUEL_DELIVERY_SCHEDULED`) or add
  `pendingDeliveryLitres`/`tankUnchanged: true` to the machine-refuel response
  when `fromYard === 0` and `shortfall > 0`, and document that the delivery
  lands in the yard, not the tank (`machinery-logistics.ts` around the shortfall
  branch, ~line 1140). See F2.
- Pass the catalog diesel product into `observe.ts:413`
  (`dieselQuoteCentsPerL`) and into `observe.ts`'s `fuel` block. See F6.
- Reuse the `pendingDeliveries` list in the `get_machinery_status` machine row
  (or at least surface a top-level `pendingFuelDeliveries` count) so the two
  orientation tools agree. See F8/F5.

## Evidence

- `probes/probe-02-quote-delivery.seed1.out` — quote ladder, ledger, arrival,
  pump price, empty-yard machine refuel.
- `probes/probe-04-cost-posting.seed1.out` — prepaid → inventory → fuel_expense
  chain.
- `probes/probe-05-economy.seed1.out` — yard capacity and tank clamp.
