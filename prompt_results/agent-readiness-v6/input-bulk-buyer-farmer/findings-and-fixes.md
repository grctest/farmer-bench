# Findings and fixes — input bulk-buyer re-audit

Ranking: **Critical** = core-loop blocker, state corruption, harness crash, or money mint; **High** = advertised capability dead, materially misleading, economically exploitable, major compliance gap; **Medium** = partial mechanic, hidden state, material agent friction; **Low** = localized schema/document/helper drift. All findings are **source-verified** against current files; none is runtime-probed.

Counts: 0 Critical · 1 High · 3 Medium · 5 Low.

---

## F-01 — High — `order_input` diesel arrives ungraded and `refuel` refuses to burn it

**Material claim (source-verified).** The catalog sells `diesel` as a normal input product (`src/farmbench/catalog/data/products/fuel.json:6-11`, category `fuel`, price index `diesel`, supplier `fuel_terminal`, with 2%/5% bulk tiers in `manifest.json:117-126`). `order_input` therefore accepts it and `placeInputOrder` schedules an `input_delivery` (`src/farmbench/engine/input-market.ts:907-920`). On the next morning, `deliverDueInputOrders` mints the inventory lot **without any `fuelGrade`/`grade` stamp** (`:1078-1114`). At the point of use, `refuel`'s `consumeDiesel` reads grade only via `persistedFuelGrade` (`src/farmbench/tools/registry/machinery-logistics.ts:1410-1421,1430-1480`), which returns `null` for an unstamped lot, and the yard branch refuses the draw with `VALIDATION_ERROR` / `field:'grade'` / `enablingTool:'get_inventory'` (`:1029-1044`). The agent pays cash for diesel it cannot burn. The sibling path — `refuel` without `machineId` → `scheduleFuelDelivery` → `machinery-system.ts#deliverDueFuel` — **does** stamp `fuelGrade:'summer'` (`machinery-system.ts:1184-1189`), so only the `order_input` acquisition path is stranded. This is the still-open item flagged in the prompt at its current owner.

**Exact fix.** In `src/farmbench/engine/input-market.ts#deliverDueInputOrders` (around lines 1100-1113), mirror the graded-lot write used by `deliverDueFuel`: when `order.productId === 'diesel'`, add `storageStructureId:'fuel_tank'` and `fuelGrade:'summer'` to the minted inventory lot (prefer by importing a single shared helper from `src/farmbench/engine/fuel-pricing.ts` or `machinery.ts`, e.g. `gradedFuelLotForDelivery`, so both delivery paths use one authority). Do **not** let a caller-supplied `grade` set the stamp — the order handler already echoes `grade` as ignored; keep `persistedFuelGrade` fail-closed for genuinely unstamped lots.

**Positive regression scenario.** Seed 1, standard, default opening: call `order_input` with `product:'diesel'`, `quantity:1000`, `supplier:'fuel_terminal'`; end the phase until the next morning; assert the delivered lot carries `fuelGrade === 'summer'`, `get_inventory` shows it, and `refuel` with `machineId` and `source:'yard'` returns `OK` with `winterDiesel === false` and consumes that lot.

**Negative regression scenario.** Seed a diesel lot with no `fuelGrade`/`grade` directly into state (or via a legacy save) and call `refuel` from yard: assert `VALIDATION_ERROR` with `field:'grade'`, no cash/ledger mutation, and state hash unchanged; also assert a caller `grade:'winter'` on an unstamped lot cannot upgrade it to winter (ignored/echoed).

---

## F-03 — Medium — Energy leg of macro pricing never receives `energyMovePct` (IB-04)

**Material claim (source-verified).** `MACRO_COUPLING_BETAS` publishes energy betas (diesel 0.6, fertilizer 0.25, chemical 0.15) (`src/farmbench/engine/input-market.ts:57-64`), and `macroAdjustedUnitPriceCents` accepts an `energyMovePct` fourth argument — but defaults it to `0` (`:118-141`, default at `:122`). Every live caller passes only three arguments: `inputMarketQuote` (`market-input-quote.ts:91-95`), `placeInputOrder` (`input-market.ts:771-775`), and `dieselQuoteCentsPerL` (`machinery.ts:1450-1454`). `macroCouplingReadout` hard-codes `energyMovePct: 0` for every indexed product (`:68-82`, line 80). The design doc explicitly notes this pending an energy ticker (`lat.md/marketing-channels.md:93`). Consequence: the buy-low persona's diesel/fertilizer/chemical energy signal is inert; only the small commodity (corn) beta moves those quotes.

**Exact fix.** Define a published, seeded energy move (e.g. an `energyMovePct` derived from a catalog energy reference or a documented market index) and thread it as the 4th argument in all three call sites named above; change `macroCouplingReadout(priceIndexId, energyMovePct = 0)` to report the live value instead of the literal `0`, and update `lat.md/marketing-channels.md:93` accordingly. Keep the finite-percentage and safe-integer guards in `macroAdjustedUnitPriceCents` intact.

**Positive regression scenario.** With a published energy move of `+10%`, assert `macroAdjustedUnitPriceCents(120, 'diesel', 0, 10) === 127` (120 × 1.06) and that `get_input_market`'s diesel row reports `betaEnergy === 0.6` and `energyMovePct === 10`; assert `placeInputOrder` charges the same lifted unit price.

**Negative regression scenario.** Unknown/null `price_index` must return the base unchanged and `macroCouplingReadout` must report null betas/no move; a non-finite `energyMovePct` must still throw `RangeError('macro moves must be finite percentages')`; a call that omits the 4th argument must remain backward-compatible at `0`.

---

## F-04 — Medium — Delivered/bulk fuel is floored at the 120 c/L fallback, so a macro dip never lowers the price

**Material claim (source-verified).** `dieselQuoteCentsPerL` can fall below the catalog base when the commodity move is negative (`src/farmbench/engine/machinery.ts:1424-1455` → `macroAdjustedUnitPriceCents`). But `fuelDeliveryCostCents` computes `baseCentsPerL = Math.max(DIESEL_PRICE_CENTS_PER_L, dieselCentsPerL)` (`src/farmbench/engine/fuel-pricing.ts:52`) with `DIESEL_PRICE_CENTS_PER_L = 120` (`:22`). It is the cost authority for both yard restock paths (`machinery-logistics.ts#orderYardFuel:1364`, `#scheduleFuelDelivery:1263`, and the yard shortfall branch `:1013`). So a 118 c/L macro-dipped quote still costs 120 c/L plus the fee — the bulk buyer's price-timing edge on fuel is nullified. (The pump path at `:918-920` uses the raw quote and is not floored, but carries a 20 c/L premium and no bulk tier.)

**Exact fix.** Remove the `Math.max(DIESEL_PRICE_CENTS_PER_L, dieselCentsPerL)` floor in `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` (line 52). Use the caller-supplied shared quote directly with a safe positive guard, e.g. `if (!Number.isSafeInteger(...))` / `Math.max(1, Math.round(dieselCentsPerL))`, matching `macroAdjustedUnitPriceCents`' 1-cent floor. Keep the `fuelBulkDiscountRate` ladder unchanged.

**Positive regression scenario.** `fuelDeliveryCostCents(1000, 110)` must be less than `fuelDeliveryCostCents(1000, 120)` by exactly `1000 * (120-110) * (1 - 0.05)` cents; assert `refuel` yard restock at a dipped quote debits the lower cost and that `get_observation.fuel.quoteCentsPerL` agrees with the order quote.

**Negative regression scenario.** `fuelDeliveryCostCents(1000, 0)` or a non-finite/negative quote must be rejected by the existing finite/non-negative guard (`:49-51`) — the 1-cent floor must not permit a zero-cost delivery; the 500/1,000 L tier boundaries and "no stacking" must remain intact.

---

## F-07 — Medium — `input_delivery` is absent from the payable wall (IB-05)

**Material claim (source-verified).** `PAYABLE_SCHEDULED_KINDS` in `src/farmbench/engine/finance/obligations-night.ts:52-57` contains only `contractor_booking`, `lease_payment`, `coop_capital_call` and `CROP_SHARE_KIND`. The scheduled loop skips everything else (`:126-138`), so `kind:'input_delivery'` orders (written by `placeInputOrder`, `input-market.ts:911`) never appear in `upcomingObligationItems`, `get_upcoming_obligations`, `get_observation.cashFlow`, or the "payables exceed cash" alert (`lat.md/finance.md:63`). Nuance: the order is **prepaid** at purchase (`input-market.ts:921-933`), so it is not truly a future cash obligation; adding it to the payable total would double-count cash already spent. The defect is an observability/composition gap: incoming deliveries and committed prepaid cash are not represented on the wall.

**Exact fix.** In `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`, add a separate `incoming` (or `prepaidInTransit`) section that folds scheduled `input_delivery` and `fuel_delivery` items (id, productId, dueDay/dueYearIndex, `amountCents`, `etaTick`) into the returned `UpcomingObligationsReport` **without** adding `amountCents` to `totalCents` or the payable-exceeds-cash alert. Extend the `UpcomingObligationsReport`/`UpcomingObligationItem` types with an `inbound: true` flag and surface it through `get_upcoming_obligations` and `get_observation.cashFlow` (observe.ts). Alternatively, if the intent is a literal payable line, mark those items `prepaid: true` and exclude them from totals. Do not simply add the kind to `PAYABLE_SCHEDULED_KINDS` (that would double-count).

**Positive regression scenario.** After `order_input` schedules a delivery due tomorrow, `get_upcoming_obligations` lists the item in the incoming/prepaid slice with the correct due day and amount, `get_observation.cashFlow` shows it, and the harvested/cash total is unchanged (no double count).

**Negative regression scenario.** A scheduled `input_delivery` with `amountCents === null` or a non-positive amount is ignored by `push` (`:83`); a delivered/removed item no longer appears; and the "payables exceed cash" alert does not fire solely because prepaid incoming deliveries exist.

---

## F-06 — Low — 2,000 L yard capacity bypassed by `order_input` diesel

**Material claim (source-verified).** `refuel` yard restock enforces `yardOnHand + pendingIncoming + litres <= YARD_TANK_CAPACITY_L (2000)` (`machinery-logistics.ts:1343-1362`, cap defined `machinery.ts:1394`). But `placeInputOrder` caps fuel only by `INPUT_STOCK_CAPS['fuel'] = 50,000` and the persisted stock seam (`input-market.ts:274-285,676-681`) — no yard-capacity check. An `order_input` of, say, 10,000 L diesel therefore succeeds and schedules a delivery that overflows the 2,000 L yard; no invariant enforces the cap (`invariants.ts:1357-1401`). Combined with F-01, that overbuy is also unburnable.

**Exact fix.** In `src/farmbench/engine/input-market.ts#placeInputOrder`, when `product.category === 'fuel'` (or `product.id === 'diesel'`), import `YARD_TANK_CAPACITY_L` from `machinery.ts` and apply the same standing-on-hand + in-transit + requested cap used by `orderYardFuel`, returning `TANK_CAPACITY` with `capacityL`, `onHandL`, `incomingL` and `requestedL` when exceeded.

**Positive regression scenario.** With 1,500 L on hand and 0 incoming, `order_input` of 600 L diesel is refused with `TANK_CAPACITY`; 400 L succeeds and schedules a delivery that exactly reaches 1,900 L.

**Negative regression scenario.** `order_input` for fertilizer (category `fertilizer`) remains governed only by `INPUT_STOCK_CAPS` and is unaffected by the yard cap; a forward `deliveryDay` order still validates 1..365 and horizon bounds.

---

## OBS-01 — Low — Observation `pendingInputs` counts stale `input_order`, never real `input_delivery`

**Material claim (source-verified).** `buildObservation`'s logistics slice counts `state.scheduled.filter(item => item.kind === 'input_order' || item.kind === 'fuel_delivery')` (`src/farmbench/engine/observe.ts:341-344`). The writers use `kind:'input_delivery'` (`input-market.ts:911`) and `kind:'fuel_delivery'` (`machinery-logistics.ts:1300`); `input_order` is never written. So pending input deliveries are invisible in `get_observation.logistics.pendingInputs`, even though `get_input_market` correctly reports `inTransit`/`etaTick`.

**Exact fix.** In `src/farmbench/engine/observe.ts` (line 342), replace `'input_order'` with `'input_delivery'`; add a stable `kind` constant shared with `input-market.ts` (`INPUT_DELIVERY_KIND`) to prevent future drift.

**Positive regression scenario.** Immediately after `order_input`, `get_observation.logistics.pendingInputs` increments by 1 and equals the count of scheduled `input_delivery` + `fuel_delivery`.

**Negative regression scenario.** After the morning delivery removes the scheduled item, `pendingInputs` returns to its prior value; a scheduled non-input kind (e.g. `lease_payment`) is not counted.

---

## F-02b — Low — Pump winter refuel on a partially full summer tank stamps full winter protection

**Material claim (source-verified).** The full-tank case is now correctly refused by `TANK_FULL` before the pump branch (`machinery-logistics.ts:903-916`), so the historical "charges fuel it never adds on a full tank" case is resolved. However the pump branch still sets `winterDiesel: pumpGrade === 'winter'` and clears `coldStartRiskPct` (`:955-958`, `:971,987`) whenever the caller requests `grade:'winter'`, even if the tank already holds summer litres and `fill` only partially tops it off. A mixed tank therefore receives full winter credit without the all-winter condition the yard branch enforces (`:1045-1052`).

**Exact fix.** In `src/farmbench/tools/registry/machinery-logistics.ts` pump branch (`:918-959`), track the persisted grade of the existing tank contents (machine `fuelGrade`/`winterDiesel` seam from `stampMachineFuelQuality`, `machinery.ts:2238-2254`) and set `winterDiesel` true only when both existing contents and the freshly bought lot are winter; otherwise leave `coldStartRiskPct` unchanged and disclose the mixed fill in `data`.

**Positive regression scenario.** An empty (or already winter) tank pumped with `grade:'winter'` sets `winterDiesel === true` and `coldStartRiskPct === 0`.

**Negative regression scenario.** A half-full summer tank pumped with `grade:'winter'` does **not** clear the cold-start risk and reports `grade:'winter'` only for the new litres; no full-tank pump call mutates state (`TANK_FULL`).

---

## F-05 — Low — Pump refuel updates cash by subtraction instead of ledger balance

**Material claim (source-verified).** The pump branch posts a balanced `fuel_expense`/`cash` ledger entry (`machinery-logistics.ts:932-948`) but then sets `finance.cashCents = state.finance.cashCents - costCents` (`:965-968`), whereas the yard branch and `placeInputOrder` refresh cash with `accountBalanceCents(ledger, 'cash')` (`:1080-1097`, `input-market.ts:972`). In the normal case these agree, but the divergence in authority means a pre-existing finance/ledger drift is preserved rather than reconciled — the same class of inconsistency the rest of the engine avoids.

**Exact fix.** In `src/farmbench/tools/registry/machinery-logistics.ts` pump branch (`:962-970`), import `accountBalanceCents` from `engine/ledger.ts` and set `finance.cashCents: accountBalanceCents(ledger, 'cash')`, matching the yard branch.

**Positive regression scenario.** A pump refuel from a state whose `finance.cashCents` matches the ledger leaves both equal to `accountBalanceCents(ledger,'cash')` and `get_balance_sheet` cash agrees.

**Negative regression scenario.** Insufficient cash still returns `INSUFFICIENT_FUNDS` with no mutation (`:921-931`); a zero/negative `litres` still yields `VALIDATION_ERROR` (`:808-811`).

---

## D-01 — Low — `supplierOrderFill` is a dead helper; live fills use a different composition

**Material claim (source-verified).** `src/farmbench/engine/input-market.ts#supplierOrderFill:144-172` is the helper the design doc names as the fill authority (`lat.md/machinery-labor.md:65,67`), but a whole-`src/` call-site search finds no invocation (only its own declaration; the sibling `supplierConstrainedQuantity` is publicly re-exported, but `supplierOrderFill` is not). The actual fill in `placeInputOrder` is inlined as `inputAvailability(orderStock, quantity, supplierStandingFactor)` followed by `rationedSupplyQuantity(...)` (`input-market.ts:691-751`). Availability is genuinely implemented, but the advertised helper can drift from the live composition and gives readers a false authority.

**Exact fix.** Either (a) make `src/farmbench/engine/input-market.ts#placeInputOrder:691-751` call `supplierOrderFill` with the persisted order stock, standing-derived availability pct and rationing-aware stock so one helper owns the fill, or (b) delete `supplierOrderFill` and update `lat.md/machinery-labor.md:65,67` and `lat.md/marketing-channels.md:93` to point at `inputAvailability` + `rationedSupplyQuantity` as the real authorities. Do not change the resulting fill arithmetic.

**Positive regression scenario.** With stock 100, availability 90% and rationing 100%, both the helper and the live order path fill 90 units and emit `PARTIAL_FILL`; `get_input_market` shows the same `available` for the same state.

**Negative regression scenario.** Stock 0 or rationing 0 yields `STOCK_OUT` with no ledger/cash mutation; a caller `supplierStockUnits` value remains in `ignoredArgs` and never changes the fill; an availability pct outside 0..100 still throws `RangeError` in the helper if retained.

---

## Resolved items deliberately NOT re-reported as open

- **IB-01** — `systems.ts#catalogSystemOptions:91,101-108` and `createStandardSystems:198-200` enable supply shocks in standard. (Historical note referenced `runConfig.shockFrequencyMultiplier`; current source uses an unconditional `shocksEnabled = true`.)
- **IB-02** — `finance-system.ts` (`:59-60,62-108,188,192`) posts a bounded daily inventory carry debit under active shocks.
- **IB-03** — catalog `manifest.json:84-97,117-126` publishes bulk-discount tiers for `chemical_dealer` and `fuel_terminal`.
- **F-02 full-tank case** — `refuel` now refuses a full tank (`machinery-logistics.ts:903-916`); only the mixed-grade residual (F-02b) remains.
- **S9 (historical schema-parity finding)** — no longer reproduces. `tools/input-schema-fallbacks.json#tools.order_input` already lists `item`, `qty`, `supplier`, `variety`/`varietyId`, `deliveryDay`/`delivery_day`/`deliverDay`, `savedSeed`, `germTested`, `supplierStockUnits`, refuge and seed-lot keys; `TOOL_ARG_KEYS_BY_NAME = {...raw.tools, ...}` (`input-schema-fallbacks.ts:297-300`) feeds `fallbackArgKeysFor` (`:1401-1420`). `refuel`'s generated keys likewise include `litres`, `source`, `grade`, `machineId`. Not reported as open.
