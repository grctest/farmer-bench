# Findings and fixes — fuel-logistics farmer

All findings are **source-verified** against current `src/farmbench`. No runtime probe was run; no test command was run. Severity: **Critical 1, High 3, Medium 3, Low 2**.

| ID | Severity | Title |
|---|---|---|
| FL-01 | Critical | Same litres expensed twice and `inventory` credited twice across refuel and burn |
| FL-02 | High | `refuel`/`orderYardFuel`/`scheduleFuelDelivery` ignore supply-shock rationing (prompt F2, still open) |
| FL-03 | High | Fuel order paths write `finance.cashCents` directly instead of the posted ledger balance (prompt F3, still open) |
| FL-07 | High | `refuel_generator` uses flat fallback price and never draws the yard diesel it claims to use |
| FL-04 | Medium | Burn cost uses requested litres, not applied litres |
| FL-05 | Medium | `stampMachineFuelQuality` has no caller and refuel never runs the fuel exit gate |
| FL-06 | Medium | No enforceable yard reserve floor; persona's "never breach reserve" has no yard-side meaning |
| FL-08 | Low | Observation quote omits catalog product; pending-fuel count names the wrong enabling tool |
| FL-09 | Low | Pump winter grade is free and caller-declared; catalog leaves the winter premium unspecified |

---

## FL-01 — Critical — Same litres expensed twice and `inventory` credited twice

**Evidence (source-verified).**
- `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` pump branch (~932–948) posts `fuel_expense` debit / `cash` credit; yard branch (~1080–1098) posts `fuel_expense` debit / `inventory` credit for the consumed book value.
- `src/farmbench/engine/machinery.ts#fuelConsumptionPosting` posts `fuel` debit / `inventory` credit for the burn; `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` (~2146–2196) calls it for any machine with `fuelTankL !== undefined`.
- `src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS` has both `fuel` and `fuel_expense`, so the two debits never net at posting time.
- Each posting is individually balanced, so `assertLedgerBalanced` passes; the drift is between the ledger and physical lots, not within a posting.

**Impact.** One litre bought from the pump is expensed at `fuel_expense` with no inventory debit, then expensed again at `fuel` with an inventory credit that has no matching debit. A litre bought from the yard is expensed at `fuel_expense` (inventory credited) and again at `fuel` (inventory credited again). `src/farmbench/engine/scoring.ts#collectRawSums` prices NAV inventory from *lots*, so the primary NAV bucket is spared, but every ledger-derived view (`buildBalanceSheetReport`, `buildCashFlowReport`, profit and loss, `environmentalQualityBreakdown`-adjacent audit rows) reports a fictitious inventory balance and duplicated fuel cost. This is state corruption by the prompt's severity definition.

**Exact fix.** Choose one expense authority and one inventory leg:
- In `src/farmbench/engine/machinery.ts#fuelConsumptionPosting`, remove the `inventory` credit and keep only the `fuel` debit, and in `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` change refuel from an expense to an inventory→machine-tank transfer: yard draw posts `machine_fuel` (new asset account or reuse `inventory` subledger) debit / `inventory` credit at book value; pump draw posts `machine_fuel` debit / `cash` credit at pump price. Burn then debits `fuel` and credits `machine_fuel` by the applied litres. This matches the doc claim that burn is the single expense moment.
- Alternatively, if refuel remains the expense moment, delete the `inventory` leg from `fuelConsumptionPosting` and make burn a physical-only tank draw with no posting. Do not keep both.
- Update `lat.md/machinery-labor.md#Fuel and logistics` wording ("one expense account ... matching credit to the diesel inventory asset") to name whichever authority is retained.

**Positive regression scenario.** With seed 1 / standard ruleset / 365-day horizon, buy 1,000 L yard diesel, refuel a machine with 100 L, run one work order that burns 50 L, then compare `accountBalanceCents(ledger,'inventory')` to the sum of diesel lot `valueCents`: they must match, and total fuel expense across `fuel`+`fuel_expense` must equal the value of fuel physically consumed (not twice that).

**Negative regression scenario.** Pump-refuel 100 L at a shocked price, burn 100 L, and assert that no `inventory` credit exists without a preceding `inventory` debit of equal or greater cents; assert that a second replay of the same work order's posting does not add a second `fuel` debit (once-key by order/tick).

---

## FL-02 — High — `refuel`/`orderYardFuel`/`scheduleFuelDelivery` ignore supply-shock rationing

**Evidence (source-verified).** `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` calls `supplyShockPriceMultiplier` but never `supplyShockRationingPct` or `rationedSupplyQuantity`. Grep of `src/farmbench` shows `rationedSupplyQuantity` only in `src/farmbench/engine/input-market.ts#supplierOrderFill` (~735–740), `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` (~150), and `src/farmbench/engine/supply-shocks.ts` own notice path. `src/farmbench/tools/registry/machinery-logistics.ts#orderYardFuel` (~1323–1397), `#scheduleFuelDelivery` (~1241–1320) and the pump branch (~918–990) impose only yard capacity and cash guards. `src/farmbench/catalog/data/products/fuel.json` sets diesel `category: 'fuel'`, so `get_input_market`'s diesel quote *does* show rationing. This confirms the prompt's still-open F2 at its current owners.

**Impact.** During a fuel shock the catalog path can be `STOCK_OUT`/`PARTIAL_FILL` while `refuel` buys the full amount at the (higher) shocked price. The persona cannot "bridge a shock with inventory" as a disciplined supply decision, and no partial-order cash protection exists on this path. `get_supply_shocks` and `get_input_market` advertise rationing as applying to fuel burn, which is materially misleading.

**Exact fix.** In `refuelToolEntry`, compute the active shocks once (`activeSupplyShocks(state.supplyShocks?.records, {yearIndex, day})`), then `rationingPct = supplyShockRationingPct(active,'fuel')` and `rationed = rationedSupplyQuantity({desiredQuantity: litres, rationingPct, substitutes: supplyShockSubstitutes(active,'fuel')})`. Use `Math.floor(rationed.availableQuantity)` as the fillable litres in `orderYardFuel`, `scheduleFuelDelivery` and the pump branch; return `STOCK_OUT` when zero and `PARTIAL_FILL` with `shortfallQuantity`, `rationingPct` and `enablingTool` when partial; never debit cash for unfilled litres. Pass the same capped quantity into `fuelDeliveryCostCents`. Correct the two tool descriptions to say rationing applies to fuel *orders* (not burn) once the fix lands.

**Positive regression scenario.** With a seeded active `fuel` shock at `rationingPct: 50`, a 1,000 L `refuel` yard order schedules 500 L (or 750 L with a listed substitute) and posts cost for exactly that quantity; a second identical call dedupes by call id.

**Negative regression scenario.** At `rationingPct: 0` with no substitutes, `refuel` returns `STOCK_OUT`, leaves `finance.cashCents` and the journal byte-identical, and no `fuel_delivery` row is created; `order_input` diesel under the same shock also returns `STOCK_OUT`.

---

## FL-03 — High — Fuel order paths write `finance.cashCents` directly instead of the posted ledger balance

**Evidence (source-verified).**
- `src/farmbench/tools/registry/machinery-logistics.ts` pump branch (~967), `#scheduleFuelDelivery` (~1292) and the funds guards (~921, ~1014, ~1365) use `state.finance.cashCents` arithmetic.
- The rest of the codebase recomputes from the journal: `src/farmbench/engine/input-market.ts#placeInputOrder` (~952, ~972), `src/farmbench/engine/machinery-system.ts#applyYardTankLeak` (~2209), `src/farmbench/engine/finance-system.ts#createFinanceSystem` (~105), and `src/farmbench/engine/effects.ts#applyEffects` (~138).
- `src/farmbench/engine/scoring.ts#collectRawSums` (~839) reads the mirror for NAV cash.

**Impact.** The mirror and the ledger are two cash authorities. Today they are kept in sync by convention, so this is a latent single-authority violation rather than an observed balance error. Any future or replayed path that posts cash without refreshing the mirror makes refuel accept or reject against a stale balance and drives NAV cash away from the journal. The prompt explicitly lists this as still open.

**Exact fix.** After each `postLedgerEntry` in `refuelToolEntry`'s pump branch and in `scheduleFuelDelivery`, set `finance.cashCents = accountBalanceCents(ledger, 'cash')`. Move the funds guard to the same authority: compare `accountBalanceCents(state.ledger, 'cash') < costCents` in the pump branch, the yard shortfall branch and `orderYardFuel`. Mirror the `placeInputOrder` pattern exactly, including the `INSUFFICIENT_FUNDS` data field naming the ledger-derived `requiredCents`/`availableCents`.

**Positive regression scenario.** Starting from a state where `finance.cashCents` is deliberately desynced from the ledger by 1,000 c, a `refuel` pump call must reject with `INSUFFICIENT_FUNDS` when the ledger balance cannot cover it; after a successful call, `finance.cashCents === accountBalanceCents(ledger,'cash')` to the cent.

**Negative regression scenario.** Under `FARMBENCH_STRICT_SCHEMAS=1` or a replay that reuses a call id, the second identical refuel must return the cached envelope without a second cash decrement; a failed ledger post must leave both the mirror and the journal untouched.

---

## FL-07 — High — `refuel_generator` uses flat fallback pricing and never draws the yard diesel it claims to use

**Evidence (source-verified).** `src/farmbench/tools/registry/infrastructure.ts#refuel_generator` (~757–829) description says "Refuel an installed automatic-transfer generator from the yard diesel supply", but the handler calls `fuelDeliveryCostCents(litres)` with no `dieselCentsPerL`, no catalog product, no `dieselQuoteCentsPerL`, and no `consumeDiesel`. `src/farmbench/engine/power-system.ts` (~375–388) likewise prices outage-night generator burn at `fuelDeliveryCostCents(litres)` with the flat 120 c/L fallback. `src/farmbench/catalog/data/products/fuel.json` publishes base 120 but shocks/macro move machinery fuel above it.

**Impact.** With an installed generator, the agent can add unlimited `generatorFuelL` at 120 c/L (plus tier) during a fuel shock, with no rationing and without depleting the 2,000 L yard stock that `refuel` must respect. This is an economically exploitable second fuel market and contradicts the advertised "from the yard diesel supply" path.

**Exact fix.** In `refuel_generator`, derive `dieselCentsPerL` with `dieselQuoteCentsPerL({catalogProduct, supplyShocks, market, yearIndex, day})`, pass it to `fuelDeliveryCostCents(litres, dieselCentsPerL)`, apply the FL-02 rationing cap, and call a shared yard-draw helper (export `consumeDiesel` or reuse the refuel yard branch) so the diesel lots lose the same litres and book value. In `src/farmbench/engine/power-system.ts#advancePowerNight` (~373–388), pass the same quoted price when available and update the cash mirror via `accountBalanceCents`. Reject with `INSUFFICIENT_FUEL` when yard stock cannot cover the requested litres.

**Positive regression scenario.** With a 2× fuel shock and 900 L in the yard, `refuel_generator` with 1,000 L returns `TANK_CAPACITY`/`INSUFFICIENT_FUEL` as appropriate, charges the shocked per-litre price, and reduces yard diesel lots by exactly the accepted litres.

**Negative regression scenario.** With no yard diesel and a healthy generator, `refuel_generator` refuses without raising `generatorFuelL` or posting cash, and outage-night burn cannot create fuel from nothing.

---

## FL-04 — Medium — Burn cost uses requested litres, not applied litres

**Evidence (source-verified).** `src/farmbench/engine/scheduler/index.ts` (~2556–2577) passes `workOrderFuelBurnL(...)` into `postWorkOrderCosts`; `src/farmbench/engine/machinery-system.ts` (~413–420) independently calls `fuelBurnAgainstReserve` and may apply only part of that burn before pausing the order with `machine refuel — tank dry` (~588–600). `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve` returns `appliedBurnL` and `dry`, neither of which reaches the posting helper.

**Impact.** A tank with, say, 10 L usable and a 50 L requested burn is charged 50 L of fuel and credits inventory as if 50 L were consumed, while the physical tank fell by only 10 L. The agent pays for fuel it never burned and the books disagree with the tank readout.

**Exact fix.** Have `postWorkOrderCosts` accept an optional `appliedBurnL`/`dry` pair. In `createSchedulerSystem`, cap the priced litres by the machine's usable fuel: `effectiveBurn = Math.min(burnLitres, Math.max(0, machine.fuelTankL - FUEL_TANK_RESERVE_L))`, and pass that to `postWorkOrderCosts`. Better: stamp `appliedBurnL` on the progressed order in the machinery tick and have the cost call read it, so the two passes cannot disagree. Price `0` when the effective burn is zero (the helper already posts nothing for zero litres).

**Positive regression scenario.** Seed 1, a full work order whose tank holds exactly its requested burn: charged litres equal applied litres and the tank lands above or at the 5 L floor.

**Negative regression scenario.** A work order with 2 L usable and a 40 L requested burn: the posting charges 2 L, the tank reaches the 5 L floor, and the order pauses with `machine refuel — tank dry` and `enablingTool: 'refuel'`.

---

## FL-05 — Medium — `stampMachineFuelQuality` has no caller and refuel never runs the fuel exit gate

**Evidence (source-verified).** `src/farmbench/engine/machinery.ts#stampMachineFuelQuality` and `#fuelQualityUpliftPct` are defined; `fuelQualityUpliftPct` is read in `machinery-system.ts#regimeFuelUplift` (~1010) and the wear multiplier (~440), but grep shows no caller of `stampMachineFuelQuality`. `fuelLotExitGate`/`fuelLotOutletGate` have live callers only in `insurance.ts`, `market-channels.ts` and `lender.ts`. `src/farmbench/tools/registry/machinery-logistics.ts#consumeDiesel` (~1430–1480) checks only `persistedFuelGrade(lot) === null`, not contamination. `lat.md/machinery-labor.md#Fuel and logistics` claims all exits pass the lot gate and that contamination raises burn.

**Impact.** A contaminated diesel lot can be drawn into a machine and burned: no `FUEL_CONTAMINATED` refusal, no contamination stamp on the machine, no quality uplift on burn/wear. The advertised compliance gate is dead on the burn outlet.

**Exact fix.** In `consumeDiesel`, for each diesel lot call `fuelLotOutletGate(lot, 'burn')` (with `requireWinter` when the machine is in a freezing window) and refuse with its `code`/`disposal` before mutating inventory or cash. Weight the drawn contamination share by litres and call `stampMachineFuelQuality` on the refuelled machine with the resulting grade and share; clear the stamp only on a clean fill. Add `stampMachineFuelQuality` to the current owner's export barrel if needed so the registry can import it.

**Positive regression scenario.** A clean summer lot refuels a machine, `stampMachineFuelQuality` writes `fuelGrade:'summer'`, `fuelContaminationPct:0`, and a later freezing dispatch returns `COLD_START_REFUSED` until a winter fill arrives.

**Negative regression scenario.** A lot stamped `fuelQualityStamp:'contaminated'` with 20% contamination returns `FUEL_CONTAMINATED` from `refuel`, leaves cash, inventory and the machine tank unchanged, and no burn/wear uplift can be produced.

---

## FL-06 — Medium — No enforceable yard reserve floor

**Evidence (source-verified).** `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L` is the only fuel reserve constant. `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` yard branch (~993–997) sets `fromYard = Math.min(fill, yardStock)` and permits `yardStock → 0`; `#orderYardFuel` only caps total litres at `YARD_TANK_CAPACITY_L`. `src/farmbench/engine/observe.ts#buildObservation` publishes yard litres but no reserve or floor.

**Impact.** The persona's edge is "keeping the yard tank above reserve", but no such enforceable state exists. The agent can only discover the yard is empty after a `refuel` fills nothing and schedules a delivery. This is hidden state/material friction rather than a crash.

**Exact fix.** Add `YARD_FUEL_RESERVE_L` (e.g. 0 or a published positive floor) in `src/farmbench/engine/machinery.ts`, enforce it in `orderYardFuel` and in the yard branch of `refuelToolEntry` (`fromYard = Math.min(fill, Math.max(0, yardStock - YARD_FUEL_RESERVE_L))`), publish it in `buildObservation.fuel` and in `get_machinery_status`, and return a `YARD_RESERVE` code with `enablingTool: 'refuel'` when a draw would breach it. If the design decision is that the yard has no reserve, document that explicitly in `lat.md/machinery-labor.md#Fuel and logistics` so the persona can be scored on the machine reserve only.

**Positive regression scenario.** With a published `YARD_FUEL_RESERVE_L` of 50 L and 600 L on hand, a 550 L `refuel` draw moves 550 L and leaves exactly 50 L; repeated draws across several ticks never reduce the yard below the published floor.

**Negative regression scenario.** With yard stock at the floor, a machine-fill request returns `YARD_RESERVE` (or a documented zero-fill + delivery path), posts no yard draw, and observation shows `lowReserve: true`.

---

## FL-08 — Low — Observation quote omits catalog product; pending-fuel count names the wrong enabling tool

**Evidence (source-verified).** `src/farmbench/engine/observe.ts#buildObservation` (~287–292) calls `dieselQuoteCentsPerL` with year/day/shocks/market but no `catalogProduct`, while `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` (~845–853) passes the catalog `diesel` product. `buildObservation` (~341–344) publishes `logistics.pendingInputs` as a count over both `input_order` and `fuel_delivery` with `enablingTool: 'schedule_delivery'`, which is a grain logistics tool, not a fuel tool. No public read returns pending fuel litres/due day/lot id.

**Impact.** Today the catalog diesel base equals the published 120 c/L fallback, so the quote agrees. If the catalog base changes, the agent's briefing price diverges from what `refuel` charges. The pending count cannot be used to plan the 2,000 L capacity check, and its enabling hint points at the wrong tool.

**Exact fix.** Pass `catalogProduct: context?.catalog?.products.products.find(p => p.id === 'diesel')` into the observation quoter (thread the catalog/context into `buildObservation`), and split `logistics.pendingInputs` into `pendingInputOrders` and `pendingFuelDeliveries` rows carrying `id`, `litres`/`quantity`, `dueDay`, `dueYearIndex` and `enablingTool: 'refuel'` for fuel.

**Positive regression scenario.** With catalog diesel base changed to 150 c/L, `get_observation.fuel.quoteCentsPerL` equals the price a `refuel` quote uses on the same day.

**Negative regression scenario.** With a pending `fuel_delivery`, observation publishes its litres and due day and no longer points the agent at `schedule_delivery`.

---

## FL-09 — Low — Pump winter grade is free and caller-declared

**Evidence (source-verified).** `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` (~837–841, ~955) accepts a caller `grade` for pump fuel and sets `winterDiesel` with no price change; `src/farmbench/catalog/data/products/fuel.json` lists `elevator-pump-surcharge` at 20 c/L and notes "Winter blend premium is specified, but its amount is not."

**Impact.** A freezing-season agent can always buy winter protection at the pump for the same price as summer fuel, removing the price/planning tradeoff that makes a winter yard stock meaningful. The grade is a caller label on the pump branch, though the yard branch correctly derives grade from persisted lots.

**Exact fix.** Add a published `WINTER_PUMP_PREMIUM_CENTS_PER_L` to `src/farmbench/engine/fuel-pricing.ts` (and the catalog quote adjustments) and include it in the pump cost; echo the caller `grade` as `ignoredArgs` unless it matches the pump's actually sold blend. Update `lat.md/machinery-labor.md#Fuel and logistics` with the premium.

**Positive regression scenario.** In a freezing window, `refuel(source:'pump', grade:'winter')` posts a higher cost than `grade:'summer'` and clears `coldStartRiskPct`.

**Negative regression scenario.** A `grade:'winter'` call cannot clear `COLD_START_REFUSED` without paying the published premium.

---

## Resolved since prior audit

- **Prompt F1 (High) — resolved, source-verified, not re-reported.** `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` now obtains its price from `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` and posts via `#fuelConsumptionPosting`/`#deliveredFuelPriceCentsPerL`. Burn and purchase therefore share one catalog/shock/macro quote authority. The dated audit's line numbers were leads only; verification used the current owner, not the older aggregate file.
- **Prompt F2 — confirmed still open** as FL-02, at `src/farmbench/tools/registry/machinery-logistics.ts#orderYardFuel`, `#scheduleFuelDelivery` and `#refuelToolEntry` (no `rationedSupplyQuantity` caller) versus `src/farmbench/engine/input-market.ts#supplierOrderFill`.
- **Prompt F3 — confirmed still open** as FL-03, at the same three machinery-logistics owners (`finance.cashCents` arithmetic) versus the ledger-balance convention in `input-market.ts#placeInputOrder` and `effects.ts#applyEffects`.
- The older `fuel-reserve-gating` report's "expensed twice / credited twice" finding is a **different** defect from the resolved price-authority item and is re-derived in current source as FL-01.
