# Stage 3 — Bulk fuel (`refuel` with/without `machineId`, `source=yard|pump`, `grade=summer|winter`, 2,000 L yard cap, reserve floor, delivery, cash, machine tanks)

**Stage verdict: Partially functional.** The advertised `refuel` surface is live and engine-authoritative: a shared diesel quote, bulk tiers, 2,000 L yard cap with next-morning graded delivery, 5 L reserve floor, machine-tank limits, FIFO consumption by persisted grade, and balanced ledger postings. Two material defects remain: **F-01 (High)** — diesel bought via `order_input` arrives ungraded and is refused by `refuel`; **F-04 (Medium)** — the delivered price is floored at the 120 c/L fallback, defeating a macro dip; plus F-06, F-02b and F-05 (Low).

## Gate assessment

| Gate | Status | Evidence (class) |
|---|---|---|
| Exposed | Pass — exactly one `refuel` entry (`order 73`, domain `machinery`, phase `M/A/E`); no `buy_fuel` tool exists anywhere in `src/` (grep: no matches). | source-verified `tools/registry/machinery-logistics.ts#refuelToolEntry:796-805`; `tools/registry/machinery.ts:2038`; grep `buy_fuel` → 0 |
| Reachable | Pass — `refuel` without `machineId` is the yard restock path (`:857-864`); with `machineId`, power-unit/capacity/full-tank guards (`:865-917`); cash gate (`:921-931`, `:1014-1024`, `:1364-1375`). | source-verified |
| Executed | Pass — dispatcher validates (`tool-validation.ts:252-327`) and invokes the registry handler; synchronous state mutation via `postLedgerEntry`, scheduled `fuel_delivery`, machine tank writes. | source-verified `dispatcher.ts#invokeToolCore:1084-`, `refuelToolEntry.invoke:805-1163` |
| Effective | **Partial** — yard-drawn litres burn from persisted graded lots and set `winterDiesel`; but `order_input` diesel never gets a grade and is refused (F-01), and the delivered price cannot fall below 120 c/L (F-04). | source-verified (F-01, F-04) |
| Observable/recoverable | Pass — `grade` is echoed in `ignoredArgs` (`:820-836`); ungraded lot refusal names `field:'grade'`, the lot id and `enablingTool:'get_inventory'` (`:1029-1044`); `TANK_CAPACITY`, `TANK_FULL`, `POWER_UNIT_REQUIRED`, `INSUFFICIENT_FUNDS`, `LIMIT_REACHED` are specific and non-destructive. | source-verified |
| Settled/durable | Pass — prepaid `prepaid_expenses`/`cash` at order, `inventory`/`prepaid_expenses` at delivery, `fuel_expense`/`inventory` at burn; unique `FUEL-*` and `FUEL-LOT-*` IDs (`scheduleFuelDelivery:1265-1272`), invariants assert unique scheduled/inventory ids (`invariants.ts:1374-1401`). | source-verified |
| Repeatable/economical | Pass for `refuel` restock; **not** for bulk diesel via `order_input` (F-01) or price-timing (F-04, F-03). | source-verified + source arithmetic |

## Complete trace

- **Public tool / exact schema:** `refuel` — `litres` (positive safe integer, `:808-811`), `machineId` optional (empty ⇒ yard restock), `source` enum `'yard'|'pump'` (default `'yard'`, `:812-819`), `grade` `'summer'|'winter'` request label (`:823-836`). The generated provider surface admits every handler key: `tools/input-schema-fallbacks.json#tools.refuel` lists `litres`, `source`, `grade`, `machineId`/`machine_id`, plus the common id/quantity keys; `TOOL_ARG_KEYS_BY_NAME = {...raw.tools, ...}` (`input-schema-fallbacks.ts:297-300`) feeds `fallbackArgKeysFor` (`:1401-1420`). `grade` is additionally an attestation key echoed as ignored (`tool-validation.ts:77-95`). Schema parity passes (no alias gap).
- **Shared quote:** `dieselQuoteCentsPerL({catalogProduct: diesel, supplyShocks, market, yearIndex, day})` (`:845-853`) → catalog 120 base, shock multiplier, commodity macro coupling (`machinery.ts#dieselQuoteCentsPerL:1424-1455`). Read observation uses the same helper without `catalogProduct` (fallback 120, `observe.ts:287-292`).
- **Bulk tiers:** `FUEL_BULK_DISCOUNT_TIERS` = 1,000 L → 5%, 500 L → 2%, no stacking (`fuel-pricing.ts:16-19,27-35`); `fuelDeliveryCostCents(litres, quote)` = gross `(base+15 c/L)` minus tier discount (`:42-55`), but with `base = Math.max(120, quote)` at line 52 — **F-04**.
- **Yard restock without `machineId`:** `orderYardFuel` checks `deliveryOutsideHorizon` (`:1206,1332`), `onHand + incoming + litres <= YARD_TANK_CAPACITY_L (2000)` (`:1343-1362`), cash (`:1364-1375`), then `scheduleFuelDelivery` prepays `prepaid_expenses`/`cash` and schedules `kind:'fuel_delivery'`, `productId:'diesel'`, `inventoryLotId:'FUEL-LOT-*'` (`:1241-1320`). Returns `grade:'summer'` as a disclosed purchase choice (`:1392`).
- **With `machineId`, `source='pump'`:** cost `fill * (quote + 20 c/L)` (`:918-920`), ledger `fuel_expense`/`cash` (`:932-948`), tank fill capped by `refuelTank` (`:949-959`), `winterDiesel = pumpGrade==='winter'` and clears `coldStartRiskPct` (`:955-958`). **F-02b** (mixed summer tank still stamped fully winter) and **F-05** (cash by subtraction at `:967` instead of `accountBalanceCents(ledger,'cash')`) live here. The full-tank case is now refused by `TANK_FULL` (`:903-916`) — partially resolved.
- **With `machineId`, `source='yard'`:** FIFO `consumeDiesel` over diesel lots (`:1430-1480`), ungraded lot refusal (`:1029-1044`), winter stamp only when every drawn litre is winter (`:1045-1052`), tank write with `refuelTank` and 5 L reserve (`:1060-1077`), `fuel_expense`/`inventory` posting (`:1079-1097`), shortfall scheduled as next-morning `fuel_delivery` with horizon guard (`:1106-1126`).
- **Night caller:** `createMachinerySystem.run` calls `deliverDueFuel(next)` unconditionally (machinery-system.ts:258-268); `deliverDueFuel` (`:1125-1207`) runs on `completedClock.phase === 'morning'`, posts `inventory`/`prepaid_expenses` and mints the delivered lot with `storageStructureId:'fuel_tank'`, **`fuelGrade:'summer'`** (`:1184-1189`). So the `refuel`-restock path is graded and burnable.
- **F-01 current owner:** the *other* fuel acquisition path — `order_input` for product `diesel` (category `fuel`, `price_index:'diesel'`, catalog `fuel.json:6-11`) — schedules `kind:'input_delivery'` (`input-market.ts:907-920`), delivered by `deliverDueInputOrders` (`:1050-1135`) which mints the lot **without `fuelGrade`**. `persistedFuelGrade` then returns null (`machinery-logistics.ts:1410-1421`), `consumeDiesel` records `grade:null` (`:1458-1462`), and `refuel` refuses with `VALIDATION_ERROR` (`:1029-1044`). Money is spent on fuel the machine will not burn. Fix in stage-4 owner `deliverDueInputOrders` (see findings).
- **Machine burn:** `machineFuelBurnL` (`machinery.ts:1552`), `defaultFuelCapacityL` (`:1534`), `machineWeightFuelUpliftPct` (`:1320-1336`), `fuelConsumptionPosting` uses `deliveredFuelPriceCentsPerL` (`:1345-1375,1378-1389`); `fuelQualityUpliftPct` / `stampMachineFuelQuality` (`:2221-2254`). Work-order fuel cost uses the same `dieselQuoteCentsPerL` (`lat.md/machinery-labor.md:65`; scheduler `postWorkOrderCosts`).
- **Reserve constants:** `YARD_TANK_CAPACITY_L = 2000` (`machinery.ts:1394`), `FUEL_TANK_RESERVE_L = 5` (`:1400`); low-reserve notice `FUEL_RESERVE_LOW` (`:1457-1459`, emitted by tools/inputs.ts:1027-1043).
- **Observation:** `observe.ts#buildObservation` `fuel` slice (`:266-302`) shows yard litres, capacity, per-machine reserves, quote, delivery fee, pump premium and bulk tiers with `enablingTool:'refuel'`.
- **Invariants:** unique scheduled/inventory IDs (`invariants.ts:1357-1401`); **no invariant enforces the 2,000 L yard cap** — enabling F-06.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `refuel` is the only yard-restock tool; no `buy_fuel` | grep `buy_fuel` in `src/` = 0; `refuelToolEntry:796-805` | source-verified |
| Bulk tiers and 15 c/L fee are published | `fuel-pricing.ts:16-19,24,27-55` | source-verified |
| Refuel restock is delivered next morning with a summer grade stamp | `scheduleFuelDelivery:1241-1320`; `machinery-system.ts#deliverDueFuel:1125-1207` (grade at 1184-1189) | source-verified |
| Ungraded diesel is refused on draw | `machinery-logistics.ts:1029-1044,1410-1421,1430-1480` | source-verified |
| `order_input` diesel arrives ungraded and is stranded | `input-market.ts:907-920,1050-1135` (no `fuelGrade`) vs `machinery-logistics.ts:1029-1044` | source-verified (F-01) |
| Delivered price floored at 120 c/L | `fuel-pricing.ts:52` `Math.max(DIESEL_PRICE_CENTS_PER_L, dieselCentsPerL)` | source-verified (F-04) |
| 2,000 L cap enforced on `refuel` but not on `order_input` diesel | `machinery-logistics.ts:1345-1362` vs `input-market.ts:676-681` (cap 50,000) | source-verified (F-06) |
| Cash/ledger settlement for pump/yard paths | `machinery-logistics.ts:932-948,1079-1097,1273-1285`; `ledger.ts#postLedgerEntry:150` | source-verified |
| Runtime behavior not re-probed | operator prohibition | not re-probed |

## Findings raised here

- **F-01 (High)**, **F-04 (Medium)**, **F-06 (Low)**, **F-02b (Low)**, **F-05 (Low)** — exact fixes and regression scenarios in `findings-and-fixes.md`.
