# 3. Bulk fuel

**Verdict: Partially functional.** The `refuel` surface is exposed and wired end-to-end: bulk tiers, 2,000 L yard cap, 5 L machine reserve, next-morning delivery, pump premium, cash posting, and grade gates all exist. Three High defects limit the persona: delivered diesel via `order_input` is ungraded (IB-F01), the yard delivered price is floored at 120 c/L so buying a dip is impossible (IB-F02), and `order_input` bypasses the yard cap/fee (IB-F03).

## Scope

Trace `refuel` with and without `machineId`, `source=yard|pump`, and `grade=summer|winter`: bulk tiers, 2,000 L yard capacity, reserve floor, delivery, cash posting, and machine-tank limits.

## Evidence matrix

| Gate | Requirement | Public surface (schema) | Registration / availability | Handler / engine | Result | Evidence |
|---|---|---|---|---|---|---|
| Exposed | One `refuel` entry, no invented `buy_fuel` | `refuel` phase `M/A/E`, args include `machineId`, `litres`, `source`, `grade` | `registry/machinery-logistics.ts#refuelToolEntry` (order 73); `TOOL_REGISTRY` one entry; **no `buy_fuel` anywhere in `src/`** | handler `refuel` | **Pass** | `source-verified`: exported schema enumerated; grep finds no `buy_fuel` |
| Reachable | Phase/capacity gates | phase `M/A/E`; no prerequisite | `availableToolsForState` | capacity → `TANK_FULL`; implement → `POWER_UNIT_REQUIRED`; unknown machine → `UNKNOWN_ID` | **Pass** | `source-verified` |
| Executed | Yard restock without `machineId` | `refuel {litres, source?, grade?}` | same | `orderYardFuel` → `scheduleFuelDelivery` (next morning); `fuelDeliveryCostCents`; `postLedgerEntry` prepaid/cash | **Pass except `source` ignored (IB-F09)** | `source-verified`: `machinery-logistics.ts` line ~832 returns before `source` check |
| Executed | Machine + `yard` draw | same | same | `consumeDiesel` FIFO; `fuelLotExitGate`; `refuelTank`; shortfall schedules delivery | **Pass** | `source-verified` |
| Executed | Machine + `pump` | same | same | `fill × (quote + 20c/L)`; posts `fuel_expense`/`cash`; sets `winterDiesel` | **Pass** | `source-verified` |
| Executed | Bulk tiers | response `discountRate`, `discountCents` | `fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` | 500 L → 2%, 1,000 L → 5% | **Pass except price floor (IB-F02)** | `source-verified`: `fuelDeliveryCostCents` clamps base to `max(120, quote)` |
| Effective | 2,000 L yard cap | `TANK_CAPACITY` with `capacityL`, `onHandL`, `incomingL` | `machinery.ts#YARD_TANK_CAPACITY_L = 2000` | `orderYardFuel` and machine shortfall check `onHand + incoming + litres` | **Pass via refuel; bypassed by `order_input` (IB-F03)**; no invariant (IB-F08) | `source-verified` |
| Effective | Machine tank capacity | `TANK_FULL`; `fuelTankL`, `capacity` | `machinery.ts#defaultFuelCapacityL`, catalog `fuel_capacity_l` | `refuelTank` clamps to capacity; implements rejected | **Pass** | `source-verified` |
| Effective | Reserve floor | observation `fuelReserveL`/`usableFuelL`; `FUEL_RESERVE_LOW` | `machinery.ts#FUEL_TANK_RESERVE_L = 5` | `fuelBurnAgainstReserve` never burns below 5 L; `lowFuelReserveObservation` alerts | **Pass** | `source-verified` |
| Effective | Grade gating | response `grade`, `ignoredArgs` | `fuel-pricing.ts#fuelLotExitGate` | caller `grade` is an `ignoredArg` on yard draws; grade comes from persisted lot; winter only from pump | **Pass with limitation** | `source-verified`: bulk yard deliveries are always summer (`deliverDueFuel`) |
| Observable | Pre-buy readout | `get_observation.fuel` | `observe.ts#buildObservation` | quote, delivery fee, pump premium, bulk tiers, pending deliveries | **Pass** | `source-verified` |
| Settled | Cash / ledger | `costCents`, `ledgerPostingId` | `postLedgerEntry` | prepaid debit/cash credit on order; inventory debit/prepaid credit on arrival; `fuel_expense` on burn | **Pass** | `source-verified` |
| Durable | Delivery idempotency | `deliverDueFuel` | `deliveryOutsideHorizon` returns `LIMIT_REACHED` at day 365 | duplicate lot id drops the schedule item, no re-post | **Pass** | `source-verified` |

## End-to-end trace

| Step | Public tool | Registration & availability | Handler | Engine mutation | Night caller | Persisted state | Observation/alert | Ledger/NAV | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Yard restock | `refuel {litres}` | `refuelToolEntry`, M/A/E | `orderYardFuel` | `scheduleFuelDelivery` writes `kind:'fuel_delivery'` | `machinery-system.ts#deliverDueFuel` on next morning | `scheduled`, `ledger`, `finance.cashCents` | `fuel.pendingDeliveries`; `FUEL_DELIVERED` notice | prepaid debit / cash credit; arrival inventory debit / prepaid credit | `machinery-logistics.ts#orderYardFuel`, `#scheduleFuelDelivery`; `machinery-system.ts#deliverDueFuel` | source-verified |
| Machine draw | `refuel {machineId, litres, source:'yard'}` | same | handler yard branch | `consumeDiesel` + `fuelLotExitGate` + `refuelTank` | burn via `machineFuelBurnL` | `inventory`, `machinery.machines[].fuelTankL` | `FUEL_RESERVE_LOW` (5 L floor) | `fuel_expense` debit / `inventory` credit | `registry/machinery-logistics.ts#refuelToolEntry`; `machinery.ts#refuelTank` | source-verified |
| Pump fill | `refuel {machineId, source:'pump', grade:'winter'}` | same | pump branch | `refuelTank`, `winterDiesel`, `coldStartRiskPct: 0` | cold-start checks read stamp | `machinery.machines[].winterDiesel` | grade readout | `fuel_expense` debit / `cash` credit | same | source-verified |
| Order diesel via input | `order_input {product:'diesel', quantity}` | `inputs`, M/A/E | `placeInputOrder` | schedules `input_delivery`, no grade, no yard cap | `market-system.ts#deliverDueInputOrders` | lot created **without** `fuelGrade` | `get_input_market` quote | prepaid / inventory | `input-market.ts#deliverDueInputOrders` | source-verified (IB-F01/IB-F03) |
| Bulk tier | derived | — | `fuelDeliveryCostCents` | `gross − round(gross × rate)` | — | — | `discountRate`, `discountCents` | — | `fuel-pricing.ts#fuelDeliveryCostCents`, `#fuelBulkDiscountRate` | source-verified |

## Arithmetic notes (source-derived)

- Base 120 c/L: no tier → 135 c/L delivered; 500 L → 132.3 c/L; 1,000 L → 128.25 c/L. Pump → 140 c/L. So a 1,000 L yard fill is ≈8.4% cheaper than the pump.
- Because of the `max(120, quote)` floor, a diesel quote of 110 c/L is still billed at 120 + 15 → 128.25 c/L at the 1,000 L tier, i.e. the dip never reaches the buyer.
- Only 2% and 5% tiers exist; the yard fee (15 c/L) exceeds the 5% discount on a 120 c/L base (6 c/L), so bulk yard diesel cannot beat the spot base price even at the top tier.

## Findings in this stage

- **IB-F01 (High)** — `order_input` diesel lots are ungraded; `refuel` refuses them (`VALIDATION_ERROR`).
- **IB-F02 (High)** — delivered price floor clips macro dips.
- **IB-F03 (High)** — `order_input` bypasses yard cap and delivery fee.
- **IB-F08 (Medium)** — no invariant for the yard cap.
- **IB-F09 (Low)** — `source` ignored without `machineId`.
- **IB-F11 (Low)** — quote omits delivery/pump adjustments.

## What was not verified

- No fixed-seed dispatcher probe was run; the day-1 diesel quote and the exact `--seed 1` delivery results are not claimed.
