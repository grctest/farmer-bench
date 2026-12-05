# 65 Stage 3 — Bulk fuel

Trace: `refuel` (machine / yard / pump) — there is **no `buy_fuel` tool**
(grep source-verified: only `refuelToolEntry` at
`tools/registry/machinery-logistics.ts:755`, registered via
`tools/registry/machinery.ts:109,2004`).

## Evidence matrix

| Item | Evidence | File:symbol |
|---|---|---|
| Tool/schema | `refuel` M/A/E machinery; handler reads `machineId, litres, source=yard\|pump, grade=summer\|winter`; `litres` positive safe integer else `VALIDATION_ERROR` | `machinery-logistics.ts:755-786` |
| Registration | Single entry order 73 | as above |
| Handler | Shared quote `dieselQuoteCentsPerL(catalog diesel, shocks, market)`; no machineId → `orderYardFuel`; pump → immediate fill at quote+premium; yard → FIFO draw from yard lots + scheduled shortfall delivery | `machinery-logistics.ts:790-802,857-999` |
| Mutation | Pump: debit `fuel_expense`/credit `cash`, tank capped by `refuelTank`. Yard draw: consume diesel lots FIFO (value pro-rata), debit `fuel_expense` for consumed value. Shortfall/yard-restock: prepaid next-morning `fuel_delivery` via `scheduleFuelDelivery` (debit `prepaid_expenses`/credit `cash`) | `machinery-logistics.ts:870-931,965-999,1159-1238` |
| Night caller | Morning: `deliverDueFuel` in machinery system (phase morning, due ≤ today, lot-id dedupe by dropping schedule) posts `inventory`/`prepaid_expenses`; burn at scheduler/machinery Night with reserve gate | `engine/machinery-system.ts#deliverDueFuel:1076`, caller `:268` |
| State | `YARD_TANK_CAPACITY_L=2000`, `FUEL_TANK_RESERVE_L=5`, per-machine capacity via catalog/`defaultFuelCapacityL`, `fuelTankL`, `winterDiesel` flag, `fuel_delivery` scheduled items | `engine/machinery.ts:1292,1298,1440`; `machinery-logistics.ts:1263,940-941` |
| Observation | Result: `litres(fill), costCents, source, grade, fuelTankL, fuelReserveL:5, usableL, effectiveCentsPerL, ledgerPostingId` (pump) / `discountRate, discountCents, delivery{id,due*,litres,costCents}, yardCapacityL, yardOnHandL` (yard) | `machinery-logistics.ts:913-930,1296-1311` |
| Ledger/NAV | Pump/yard-draw expense posts immediately; delivery prepaid→inventory at amount paid (incl. tier discount) | as above |
| Evidence class | source-verified | — |
| Gate verdict | **Mostly functional; grade-on-yards-restock gap** | below |

Bulk tiers: `FUEL_BULK_DISCOUNT_TIERS=[{1000L,5%},{500L,2%}]`
(`engine/fuel-pricing.ts:15-18`); `fuelDeliveryCostCents` =
litres×(base+15c fee) − tier discount, **base floored at 120c/L** (see 02).
Cumulative cap enforced both paths: machine-yard
`yardAfter+pendingIncoming+shortfall > 2000 → TANK_CAPACITY`
(`machinery-logistics.ts:939-953`); yard restock same check (`:1263`).
Horizon guard: next-morning delivery past session year → `LIMIT_REACHED`
(`:1120-1260`) — day-365 bulk buy is refused rather than stranding prepaid cash.
Burn: `machineFuelBurnL` + `machineWeightFuelUpliftPct` consumed in
machinery/scheduler systems with 5 L reserve gate
(`engine/machinery.ts:1458,1218`; `scheduler/machine-capability.ts:287`).

**Grade gap:** handler validates `grade` then, for no-machineId path, calls
`orderYardFuel(state, litres, dieselCentsPerL)` without grade
(`:800-802`); result hardcodes `grade:'summer'` (`:1306`). A winter-grade
bulk yard buy silently arrives as summer diesel lot (no grade stamp in
`scheduleFuelDelivery`). Machine path honours `grade=winter`
(`winterDiesel`, winter-swap when full, `:846-900`).

## Gates

- **Exposed: Pass** — one `refuel` entry; `buy_fuel` correctly absent.
- **Reachable: Pass** — yard restock without machineId is the documented path.
- **Executed: Pass** — pump immediate; yard draw + scheduled delivery execute.
- **Effective: Partial** — tiers/cap/reserve effective; winter grade ineffective on yard restock; sub-120 dip floored (02).
- **Observable/recoverable: Pass** — `TANK_FULL/TANK_CAPACITY/INSUFFICIENT_FUNDS/
  POWER_UNIT_REQUIRED` (implements with null catalog tank) are specific, non-destructive.
- **Settled/durable: Pass** — prepaid→inventory once; duplicate lot id drops schedule silently in `deliverDueFuel:1100-1106` (no double-post).
- **Repeatable: Pass** — repeat orders accumulate to cap then refuse cleanly.

Finding → **65-M5** (grade ignored on yard restock).
