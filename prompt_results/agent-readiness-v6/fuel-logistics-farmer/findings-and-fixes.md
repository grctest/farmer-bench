# Findings and fixes

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

## FL-1 (Critical) — Delivered diesel lots have no persisted fuel grade, so the yard draw is unusable

- **Where:** `src/farmbench/engine/machinery-system.ts#deliverDueFuel` (lot creation at 1167-1179); `src/farmbench/engine/input-market.ts` (input delivery lot at 1099-1113); `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` (ungraded-lot rejection at 1062-1077); `#persistedFuelGrade` (1447).
- **Why:** `persistedFuelGrade` returns null for a lot with neither `fuelGrade` nor a fuel-valued `grade`, and refuel refuses to assume summer or winter. The only diesel lot that carries `fuelGrade` is the opening lot (`src/farmbench/engine/scenario.ts:614`). Every delivered lot is therefore refused when drawn, after the opening stock is gone.
- **Effect:** the bulk-tier/delivery strategy is a dead loop; the only remaining refuel source is the pump at a 20 c/L premium. The yard tank accumulates undrawable inventory that still counts at NAV.
- **Fix:** stamp `fuelGrade` (and, where known, contamination) on diesel lots created by `deliverDueFuel` and input delivery, sourced from the scheduled order (or a documented summer default with the grade echoed). Reuse `stampMachineFuelQuality` or a lot-level equivalent.
- **Positive regression:** schedule a yard delivery, let it arrive, refuel a machine; expect `OK`, tank filled from the delivered lot, `winterDiesel` derived from the lot stamp.
- **Negative regression:** schedule a delivery whose grade is absent and confirm the refusal names the lot and the enabling tool (`get_inventory`) with no state mutation.

## FL-2 (High) — Supply-shock rationing is bypassed at refuel order time

- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts#scheduleFuelDelivery` (1278), `#orderYardFuel` (1360); compare `src/farmbench/engine/input-market.ts#placeInputOrder` (rationing at 735).
- **Why:** the diesel quote applies `supplyShockPriceMultiplier`, but neither refuel path calls `rationedSupplyQuantity`; `order_input` does. The later shock sweep over scheduled items is a refund backstop, not order-time parity.
- **Effect:** a shock-rationed market still sells a full yard delivery through `refuel`; the agent plans on litres that may be rationed or refunded later, and prepaid cash is tied up meanwhile.
- **Fix:** apply the same rationing/substitute logic in `orderYardFuel` and the shortfall branch of `scheduleFuelDelivery`, returning the rationed quantity and the shock percentage in the result data.
- **Positive regression:** with an active fuel shock at 50% rationing, a 1,000 L yard order schedules ~500 L and reports `rationingPct`.
- **Negative regression:** no shock → full quantity, unchanged cost.

## FL-3 (Medium) — Cash mirror is written beside the ledger instead of derived from it

- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts#scheduleFuelDelivery` (ledger posting at 1310-1322, cash write at 1327-1330); pump branch (998-1001).
- **Why:** the ledger already credits `cash`, and `finance.cashCents` is decremented again by hand. Any future re-derivation from posted entries double-counts.
- **Effect:** bookkeeping drift risk; a caller reading the posted balance sees a different number from `finance.cashCents`.
- **Fix:** post once and assign `cashCents` from the resulting ledger balance (or a single shared `postCash` helper) in both branches.
- **Positive regression:** after a delivery, `finance.cashCents` equals cash-derived-from-ledger.
- **Negative regression:** insufficient funds refuses before any posting.

## FL-4 (Medium) — No enforceable yard reserve floor

- **Where:** `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L` (1378), `#FUEL_TANK_RESERVE_L` (1384); `refuelToolEntry` yard draw (`fromYard = min(fill, yardStock)`).
- **Why:** reserve semantics exist only for machine tanks. The yard can be drawn to 0 L.
- **Effect:** the persona's "never breach reserve" rule cannot be enforced by the engine; a stockout is discovered only when the next delivery is a day away.
- **Fix:** add a documented yard reserve constant and refuse/clamp a draw below it, or publish the absence explicitly in the tool result and docs.
- **Positive regression:** drawing below the reserve is refused with a specific code and the enabling tool (`refuel`/delivery).
- **Negative regression:** drawing exactly to the reserve succeeds.

## FL-5 (Medium) — A never-refueled machine bypasses the tank regime but still pays fuel

- **Where:** `src/farmbench/engine/machinery-system.ts` fuel draw gate (381-421: requires `machine.fuelTankL !== undefined`); `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` (2150-2162 fallback).
- **Why:** burn and dry-order pause only run when a tank exists, but the scheduler prices burn regardless and posts it against cash.
- **Effect:** a machine that is never refueled can work indefinitely with no reserve or stall, while a refueled machine can run dry. The two machines face different physics for the same operation.
- **Fix:** either require a tank for fuel-consuming power units (refuse the order with `POWER_UNIT_REQUIRED`) or run the reserve draw from a default capacity (`defaultFuelCapacityL`) so the stall path applies.
- **Positive regression:** a tankless tractor running a field op either is refused or draws from a default tank and can stall.
- **Negative regression:** implements still refuse with `POWER_UNIT_REQUIRED` and burn through their tractor.

## FL-6 (Low) — Two fuel expense accounts

- **Where:** `refuelToolEntry` pump branch posts `fuel_expense` (965); `fuelConsumptionPosting` posts `fuel` (1355).
- **Fix:** use one account id (or document the split as intentional and reconcile it in reports).
- **Positive regression:** pump purchase and burn land on the same expense line.
- **Negative regression:** existing reports keep their totals after the merge.

## FL-7 (Low) — Misleading yard-order result

- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts#orderYardFuel` (1422-1431).
- **Why:** returns `litres: 0` and `grade: 'summer'` although a delivery was scheduled and no grade is known.
- **Fix:** return `litres` as the scheduled quantity and `grade: null` (or omit), with `source: 'delivery'`.
- **Positive regression:** result litres equal the scheduled quantity.
- **Negative regression:** a capacity rejection still reports zero delivered.

## FL-8 (Low) — Delivery price floor hides cheaper market quotes

- **Where:** `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` (52: `Math.max(DIESEL_PRICE_CENTS_PER_L, dieselCentsPerL)`).
- **Why:** a catalog or shock quote below 120 c/L is floored back to 120 for the delivered price, while `scheduleFuelDelivery` computes the discount and gross from the raw quote.
- **Effect:** the discount display and the charged cost can disagree, and cheap diesel never gets cheaper.
- **Fix:** use the passed quote consistently (fallback only when it is absent) or document the floor as a deliberate minimum and use it in both places.
- **Positive regression:** a 100 c/L quote yields gross and net both derived from 100 c/L.
- **Negative regression:** absent quote still uses the 120 c/L published fallback.
