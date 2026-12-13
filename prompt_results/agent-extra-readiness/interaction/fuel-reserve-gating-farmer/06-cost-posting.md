# Stage 6 - Cost posting

Prompt stage 6: does `runScheduler` post fuel cost tied to litres burned and
delivered price, or a flat hourly charge - and is it charged once?

## What works

- `runScheduler`'s caller posts per progressed order:
  `burnLitres = workOrderFuelBurnL({...}) * tillageFactor`, then
  `postWorkOrderCosts(state, order, burnLitres, wear, clock, dieselProduct)`
  - `src/farmbench/engine/scheduler/index.ts:2472-2500`.
- `postWorkOrderCosts` (`2053-2130`) is litre-based, not flat:
  - price comes from state through `dieselQuoteCentsPerL` (catalog base +
    supply shocks + macro) (`2061-2067`);
  - with a machine tank it builds `fuelConsumptionPosting(burnLitres, price)`
    (`engine/machinery.ts:1406-1436`) and posts `fuel` debit / `inventory`
    credit (`2072-2084`, `2092-2098`, `2106-2115`);
  - without a tank regime it posts `cash` credit instead (`2108-2110`);
  - wear posts a `repairs` debit in the same entry (`2085-2104`).
- The delivered price helper applies the bulk tier and delivery fee
  (`machinery.ts:1438-1450`).

## What is broken or missing

**FR-01 - the same litre is expensed twice.**

- The yard `refuel` path consumes the diesel lots (`consumeDiesel`,
  `tools/registry/machinery-logistics.ts:1069-1070`) and posts
  `fuel_expense` debit / `inventory` credit for their book value
  (`1122-1145`). A pump refuel posts `fuel_expense` debit / `cash` credit
  (`985-1035`).
- The later work burn posts `fuel` debit / `inventory` credit for the same
  litres (`scheduler/index.ts:2072-2115`).
- Net effect: `fuel_expense` + `fuel` are debited for one litre, and
  `inventory` is credited twice while the yard lot was only removed once. The
  machine tank is not a ledger asset, so nothing carries the first debit.
- Both halves are pinned by separate tests:
  `tests/unit/engine/p1-fuel-refuel.test.ts:39-52` (refuel debits
  `fuel_expense`, cash unchanged) and `tests/unit/w3-fuel.test.ts:87-107`
  (burn debits `fuel`, credits `inventory`). The integration between them is the
  defect.
- The pump case is worse: the burn credits `inventory` for fuel that was bought
  for cash and was never an inventory asset.

Secondary: the refuel path prices the drawn fuel at delivered bulk price and the
burn path re-prices the same litres (at a different bulk tier, because the burn
litres are small), so the two charges can use different cents per litre.

## Exact fix

Pick one settlement authority:

1. **Tank as asset (preferred):** add a `fuel_in_tanks` asset account. Yard
   refuel posts `fuel_in_tanks` debit / `inventory` credit (plus delivery cost
   to cash); pump refuel posts `fuel_in_tanks` debit / `cash` credit; work posts
   `fuel` debit / `fuel_in_tanks` credit for the **applied** burn. Remove the
   `fuel_expense` debit from refuel and the `inventory` credit from burn.
2. **Minimal:** keep the refuel posting, and make the burn posting charge only
   wear (drop the `fuel`/`inventory` entry), accepting that burn litres are not
   recorded at work time.
3. **Alternative:** keep the burn posting and remove the `fuel_expense`
   posting from refuel, keeping only the cash delivery cost.

- **Positive regression:** for one refuel + one work phase, total fuel expense
  equals the delivered value of the litres actually burned, and the inventory
  account changes exactly by the yard lots removed.
- **Negative regression:** `refuel` still refuses an over-capacity fill and
  still charges the shortfall delivery; work still posts wear and still refuses
  a dry machine.
