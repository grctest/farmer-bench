# Stage 2 — Capital

**Question:** can the agent acquire/lease machinery, buy fuel, schedule maintenance and run shop repairs, and do those actions make real, settled state changes?

## Intended behavior (design docs)

- `lat.md/machinery-labor.md#Acquisition and auctions` names `buyMachine`, `sellMachine`, `leaseMachineCostCents`, `auctionSettlement` and factory options.
- `lat.md/machinery-labor.md#Machinery wear`, `#Fuel and logistics` and `#Shop, parts and preventive maintenance` describe wear, refuelling, bulk-fuel tiers, `schedule_maintenance` and bay-gated repair jobs that apply the real `repairMachine`.
- `lat.md/finance.md#Ledger` requires every money movement to be a balanced posting. The NAV-exploit fix is recorded in `lat.md/machinery-labor.md#Machinery wear`: each machine carries a stable `fullConditionValueCents` basis so repairs/resale cannot compound NAV.

## What works now (all verified as real state mutation on seed 1)

- **`buy_machine`** (`src/farmbench/tools/registry/machinery.ts`:142) resolves a catalog equipment id, handles used/new price, factory options, lead-time delivery, optional term financing, and posts a balanced `equipment`/`cash` entry. Rejections: `UNKNOWN_EQUIPMENT`, `USED_UNAVAILABLE`, `LOAN_LIMIT_EXCEEDED`, `INSUFFICIENT_CASH`, `DUPLICATE_MACHINE`. It stamps `fullConditionValueCents` on the new machine (the v1 NAV exploit remains fixed — `implementation-status.md` "Machinery NAV exploit fixed").
- **`lease_machine`** (`machinery.ts`:511) posts month 1 to `rent`/`cash`, schedules months 2–12 as lease items, and stamps lead-time delivery.
- **`sell_machine`** (`machinery.ts`:358) uses `auctionSettlement`, guards machines bound to work orders, and posts proceeds/gain/loss.
- **`schedule_maintenance`** (`machinery.ts`:467) flips `maintenanceScheduled` on a real machine; settlement is in the Night machinery pass (Evening-only). It returns a quote without a same-phase posting — by design, but easy to misread as settled.
- **`refuel`** (`src/farmbench/tools/registry/machinery-logistics.ts`:176) fills the machine tank from the yard tank (or premium pump), posts `fuel_expense`/`cash`, supports winter grade and bulk tiers, and can order yard-tank delivery with no `machineId`. Seed 1 `{machineId:'utility_tractor_75', litres:500, source:'yard'}` filled 70 L at `costCents: 0` (yard stock present).
- **`manage_shop`** (`src/farmbench/tools/registry/shop.ts`:26) exposes `due`/`order`/`open`/`complete`/`status`. Seed 1 `order oil_filter x2` appended a parts line arriving day 3; `status` returned `bayHours: 16`. `orderParts`/`openRepairJob`/`completeRepairJob` (`src/farmbench/engine/shop.ts#shopToolEntries`) call the real `repairMachine` on completion.

## What is broken or missing now

1. **The opening already owns the whole fleet (F13, still open).** Seed-1 `get_machinery_status` returned 10 delivered machines (`utility_tractor_75`, `row_crop_tractor_150`, `planter_8row`, `combine_class7`, `grain_header_20ft`, `corn_header_8row`, `grain_truck_25t`, `sprayer_pull_60ft`, `chisel_plow_12ft`, `field_cultivator_15ft`). The canonical opening is built from `catalog.equipment.starting_fleet` (`src/farmbench/engine/scenario.ts`:312) unconditionally; no `custom_hire_operator` opening or reduced-fleet run option exists in `SCENARIOS` (`src/farmbench/runner/scenario-library.ts`). For a service operator, `buy_machine`/`lease_machine` are reachable but unnecessary, so "does the year pay back machinery" has no clean capital outlay to measure.
2. **No first-class bulk-fuel tool (still open).** `fuelBulkDiscountRate`, `FUEL_BULK_DISCOUNT_TIERS` and `YARD_TANK_CAPACITY_L` (`lat.md/machinery-labor.md#Fuel and logistics`) are reachable only through `refuel`'s yard-delivery branch; a bulk buy must be expressed as `refuel` with no `machineId`.
3. **Upkeep is not linked to revenue-generating custom jobs (F8, still open).** Contractor work posts no fuel and adds no wear (see [stage-4-delivery.md](stage-4-delivery.md)), so maintaining a fleet has no cost-side connection to service income.

## Exact fixes

- Add a `custom_hire_operator` opening scenario (or run-config option) with a small base and one or two machines so payback can be measured against an actual purchase/lease (F13).
- Expose a first-class `buy_bulk_fuel` tool, or prominently document the `refuel` with empty `machineId` path in its description and in `PROFIT_OPPORTUNITIES`.
- Post fuel and machine wear when contractor work completes (F8), so upkeep has a revenue-linked driver.
