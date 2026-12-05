# 82 — Findings and fixes (ranked)

Severity per prompt §6. Every finding: exact fix (file/symbol) + proposed
positive and negative regression scenarios. All claims **source-verified**
unless labelled otherwise. Runtime was not re-probed; regressions are proposals.

## F1 — High: burn is priced by three different formulas; purchase tiers, catalog base, and macro never reach burn expense

- **Where:** `engine/scheduler/index.ts#postWorkOrderCosts` (`:1865-1939`),
  scheduler-local `deliveredFuelPriceCentsPerL` (`:1763-1768`),
  `engine/machinery.ts#fuelConsumptionPosting`/`deliveredFuelPriceCentsPerL`
  (`:1243-1287`), vs purchase `engine/machinery.ts#dieselQuoteCentsPerL`
  (`:1329-1360`) + `engine/fuel-pricing.ts#fuelDeliveryCostCents` (`:42-55`).
- **Defect:** regime burn uses `120*shockMult` (no catalog, no macro, fee not
  multiplied); non-regime burn uses `(120+15)*mult` (fee multiplied);
  purchase uses `max(120, catalog*shock*macro)+15`. Bulk tier keys on
  per-trip burn litres (usually <500 ⇒ no tier) instead of purchase lots.
  Regime leg credits `inventory` at phantom price, drifting the subledger
  from FIFO lot book values. Prompt's still-open F1 **confirmed**.
- **Fix:** In `engine/fuel-pricing.ts` add one exported
  `deliveredFuelPriceCentsPerL(litres, dieselCentsPerL)` (move the machinery.ts
  version there; delete the scheduler-local copy). In
  `scheduler/index.ts#postWorkOrderCosts`: compute
  `quote = dieselQuoteCentsPerL({catalogProduct, supplyShocks: active-filtered, market, yearIndex, day})`
  (thread catalog through scheduler context or store the last quoted diesel
  price on state at purchase time) and:
  - regime leg: credit `inventory` at consumed lot book value (reuse the
    `consumeDiesel` FIFO valuation from `tools/registry/machinery-logistics.ts:1314`)
    instead of a recomputed price — burn of already-paid fuel must not reprice;
  - non-regime fallback only: `burn * deliveredFuelPriceCentsPerL(burn, quote)`.
  Remove `fuelMultiplier` post-multiplication in both legs.
- **Proposed regression (+):** fixed seed, catalog diesel base ≠120 with an
  active fuel shock + macro move; buy 1,000L via yard `refuel`, run a
  work order burning a known litre amount; assert ledger `fuel` expense for
  the burn equals FIFO book value of the burned litres and total cash equals
  the tiered purchase cost.
- **Proposed regression (−):** machine without `fuelTankL` burns under the
  same shock; assert expense uses the same quote helper (no `120*mult`
  divergence) and no zero/1-cent phantom posting for 0-litre passes.

## F2 — High: `refuel` bypasses active supply rationing at order time

- **Where:** `tools/registry/machinery-logistics.ts#refuelToolEntry`,
  `orderYardFuel` (`:1241`), `scheduleFuelDelivery` (`:1159`) — no call to
  `supplyShockRationingPct`/`rationedSupplyQuantity`
  (`engine/supply-shocks.ts:131-213`). Contrast
  `engine/input-market.ts#placeInputOrder` (`:710-733`).
  `revalidateSupplyShockExposure` (`engine/supply-shocks.ts:370`) only
  handles shocks that start *after* the order.
- **Defect:** during an active fuel shock an agent can take full 2,000L
  deliveries at the shocked price while `order_input` for the same diesel is
  rationed to `fulfillable`. Prompt's still-open F2 **confirmed**.
- **Fix:** in `scheduleFuelDelivery`, before posting prepaid: compute
  `rationingPct = supplyShockRationingPct(activeSupplyShocks(state.supplyShocks?.records, clock), 'fuel')`
  and `rationed = rationedSupplyQuantity({desiredQuantity: litres, rationingPct, substitutes})`;
  schedule `floor(rationed.availableQuantity)` litres (integer-litre
  invariant), price only the fulfilled litres, and return
  `PARTIAL_FILL`/`STOCK_OUT` data mirroring `placeInputOrder`. Also floor
  the quantity in `revalidateSupplyShockExposure` (`:436`) to whole litres.
- **Proposed regression (+):** active fuel shock rationing 40% with no
  substitutes; yard `refuel` 1,000L → scheduled quantity 400L, prepaid =
  400L tiered cost, code surfaces rationing.
- **Proposed regression (−):** rationing 0% ⇒ `STOCK_OUT`, no ledger posting,
  cash unchanged; shock starting after order still refunds via revalidation
  exactly once (existing path preserved).

## F3 — Medium: `order_input` diesel is a second purchase authority (fee/tier/capacity/lead divergence)

- **Where:** `tools/registry/inputs.ts:154-…` (`order_input`) →
  `engine/input-market.ts#placeInputOrder` (`:578-999`) vs
  `machinery-logistics.ts#orderYardFuel`/`scheduleFuelDelivery`.
- **Defect:** supplier tier table, standing multiplier, strike/price-shock
  draws, supplier lead days, no 15c/L fee, and **no 2,000L yard-capacity
  check** on the input path. Same litres, different contract. (Prompt's
  "second cash authority" is realised here as a second *pricing* authority;
  both paths post prepaid/cash balanced entries — source-verified — so the
  defect is economic divergence, not unbalanced cash.)
- **Fix:** in the `order_input` handler (`tools/registry/inputs.ts`), when
  `product.id==='diesel'`, delegate to the yard path
  (`orderYardFuel` with the shared `dieselQuoteCentsPerL`) or apply the same
  fee+tier+yard-capacity legs inside `placeInputOrder` for category `fuel`.
  Keep rationing at order time (F2) for both.
- **Proposed regression (+):** `order_input` diesel 500L and yard `refuel`
  500L on identical state produce identical cost, due day, and capacity
  behaviour.
- **Proposed regression (−):** `order_input` diesel that would exceed
  2,000L on-hand+incoming → `TANK_CAPACITY`, no posting (today it books).

## F4 — Medium: purchased power units evade the fuel regime until first refuel

- **Where:** burn gate `engine/machinery-system.ts:389-425`
  (`fuelTankL !== undefined`); acquisition `engine/equipment-acquisition.ts`
  (no `fuelTankL` stamp — grep-verified absence); opening fleet correctly
  stamped at `engine/scenario.ts:608-614`.
- **Defect:** a bought machine never runs dry and never pauses for refuel;
  scheduler falls back to the non-regime cash leg indefinitely.
- **Fix:** stamp `fuelTankL`/`fuelCapacityL` in `buyMachine`
  (`engine/equipment-acquisition.ts`) from
  `fuelCapacityFor(equipmentId, catalog)` (null ⇒ implement, no stamp), mirroring
  scenario construction. Defence-in-depth: in `createMachinerySystem`, treat
  a power unit with catalog capacity but undefined `fuelTankL` as regime
  with `fuelTankL = capacity` initialised once.
- **Proposed regression (+):** buy a tractor, run an active order past tank
  depletion → order pauses `machine refuel — tank dry`; `refuel` recovers it.
- **Proposed regression (−):** buy an implement (null catalog capacity) →
  no `fuelTankL` stamp, tractor burns through the power unit as today.

## F5 — Medium: observation quote omits catalog base; inbound fuel unquantified

- **Where:** `engine/observe.ts:242-256` (fuel block) and `:288-299`
  (logistics count).
- **Fix:** thread the catalog diesel product into `buildObservation`
  (or publish the quote from the last purchase handler result) so
  `quoteCentsPerL` uses the same `dieselQuoteCentsPerL` inputs as `refuel`;
  add `pendingFuelL` and `nextFuelDueDay` computed from
  `scheduled.filter(kind==='fuel_delivery')` to the fuel block.
- **Proposed regression (+):** catalog diesel base 200c/L, no shocks:
  observation quote equals `refuel` effective pre-fee price.
- **Proposed regression (−):** no pending delivery → `pendingFuelL:0`,
  `nextFuelDueDay:null`, shape unchanged for existing consumers.

## F6 — Low: disclosure defects in yard path

- `scheduleFuelDelivery` discount gross uses raw quote while
  `fuelDeliveryCostCents` uses `max(120,quote)`
  (`machinery-logistics.ts:1180` vs `engine/fuel-pricing.ts:52`):
  `discountCents` overstated when quote <120.
- `orderYardFuel` returns `grade:'summer'` hardcoded and `litres:0`
  (`:1301,1306`); delivered lots carry no grade stamp (winter requests
  silently become summer lots — `fuelLotExitGate` winter checks then fail
  closed at burn, which is safe but surprising).
- **Fix:** compute `discountCents` from the same gross as
  `fuelDeliveryCostCents` (export a small helper), echo the requested
  `grade`, stamp `fuelGrade` on the scheduled item and delivered lot, and
  return `litres` = ordered litres for the yard branch.
- **Regressions:** (+): quote 100c/L, 600L order → `discountCents` equals
  gross−cost from `fuelDeliveryCostCents`. (−): winter yard order → lot
  `fuelGrade:'winter'`; summer default unchanged.

## F7 — Low: day-365 delivery guard is year-scoped, not session-scoped

- **Where:** `deliveryOutsideHorizon` (`machinery-logistics.ts:1120-1125`).
- **Fix:** pass the session horizon (run config / years) into the guard;
  only reject when due ordinal exceeds the session end.
- **Regressions:** (+): 2-year run, day-365 order delivers year2 day1.
  (−): 1-year run, day-365 order still `LIMIT_REACHED` with no posting.

## F6b — Low (design disclosure): no yard reserve floor

Persona-level only; machines have the 5L floor (`fuelBurnAgainstReserve`).
If a yard floor is intended, add `YARD_TANK_RESERVE_L` + check in
`orderYardFuel`/machine draw; otherwise document "yard may reach 0" in the
`refuel` tool description. Regression: agent-policy test only until decided.
