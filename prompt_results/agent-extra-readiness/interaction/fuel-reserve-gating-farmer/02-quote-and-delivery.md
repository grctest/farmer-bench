# Stage 2 — Quote and delivery

**Verdict: WORKS-WITH-GAPS.**
**Evidence: source-verified; runtime-probed: none** (fixed-seed dispatcher probe skipped).

## Design contract (committed-artifact)

`lat.md/machinery-labor.md#Fuel and logistics`: `FUEL_DELIVERY_FEE_CENTS_PER_L`
(15), two non-stacking tiers (1,000 L → 5%, 500 L → 2%), `fuelDeliveryCostCents`
prices a delivered quantity, `refuelTank` fills the 2,000 L yard tank, and the
shared `dieselQuoteCentsPerL` supplies the catalog/shock/macro base.

## What works — live caller chains

- `engine/fuel-pricing.ts#fuelDeliveryCostCents` (:42–55) computes
  `litres × (max(120, dieselCentsPerL) + 15) × (1 − fuelBulkDiscountRate(litres))`.
  Live callers:
  - `tools/registry/machinery-logistics.ts#refuelToolEntry` — yard shortfall quote
    at :1013, and via `#scheduleFuelDelivery` at :1263 and `#orderYardFuel` at :1364.
  - `tools/registry/storage.ts` (:622, :680), `tools/registry/infrastructure.ts` (:788),
    `engine/drying.ts` (:1051), `engine/power-system.ts` (:375),
    `engine/automation-effects.ts` (:879).
- **Quote matches ledger posting.** In `#scheduleFuelDelivery`
  (`machinery-logistics.ts:1241–1320`) `costCents = fuelDeliveryCostCents(litres, dieselCentsPerL)`
  (:1263) is posted as `prepaid_expenses` debit / `cash` credit (:1273–1285) and
  stored as `scheduled[].amountCents` / `quantity`; the same `costCents` is echoed
  in `data.delivery` and `data.quotedDeliveryCents` (:1135, :1141). No second
  price is derived for the ledger.
- **Lands on the right day and tank.** Yard restock without a machine goes through
  `#orderYardFuel` (:1323–1398) with next-morning `dueDay = day + 1`
  (`#nextMorning`, :1189–1198) and a `TANK_CAPACITY` guard against
  `YARD_TANK_CAPACITY_L` (:1345). `engine/machinery-system.ts#deliverDueFuel`
  (:1124–1207) runs on morning ticks, posts `inventory` debit /
  `prepaid_expenses` credit and mints an inventory lot with `inventoryLotId`,
  `quantity`, `valueCents = amountCents` and `fuelGrade: 'summer'`.
- The base quote is shared: `refuelToolEntry` calls
  `engine/machinery.ts#dieselQuoteCentsPerL` (:845–853) before any delivery price,
  matching `lat.md/machinery-labor.md#Fuel and logistics`.
- `#refuelTank` (`machinery.ts:613–643`) is a live clamp helper, called inline at
  `machinery-logistics.ts:954` (pump) and `:1064` (yard) as
  `refuelTank(0, tankBefore + fill, capacity)`; the space/fill computation itself
  is inline in the tool (:903–917). Not a dead helper, but the fill logic is
  duplicated at the caller.

## What is broken or missing for the agent

- **H1 (cross-reference, stage 6).** The yard draw at `machinery-logistics.ts:1079–1097`
  posts `fuel_expense` debit / `inventory` credit for `consumedValueCents` after
  `#consumeDiesel` (:1430–1480) reduces the physical lots; the later work-order
  burn credits `inventory` again. The quote/delivery seam itself is correct; the
  book is not.
- **M5 — fractional shortfall can throw instead of scheduling a delivery.**
  `litres` is validated as a safe integer (:809), but `space = capacity − tankBefore`
  (:903) and `tankBefore` is written with hundredth-litre rounding after burn
  (`machinery.ts#fuelBurnAgainstReserve`, :1506; `machinery-system.ts:515/526`), so
  `fill = Math.min(litres, space)` (:917) can be fractional. When yard stock is
  below that fractional fill, `shortfall = fill − fromYard` (:995) is fractional
  and `fuelDeliveryCostCents(shortfall, …)` (:1013) throws `RangeError`
  (`fuel-pricing.ts:46` requires a non-negative safe integer). The precondition is
  reachable once opening 1,000 L is drawn down while a machine tank is partially
  burned.
- **M3/M2 (cross-reference).** The burn re-derives a bulk tier on its own quantity
  rather than conserving the delivered lot price; see stages 3/6.

## Fix (summary; full fix in findings-and-fixes.md)

Round `fill`/`shortfall` to whole litres before pricing (or relax
`fuelDeliveryCostCents` to integer-cent arithmetic on fractional litres) and keep
the quoted cents as the single amount posted and echoed.
