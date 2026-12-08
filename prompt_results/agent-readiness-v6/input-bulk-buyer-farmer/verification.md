# Verification

## What was verified

- `refuelToolEntry` is a real registry entry (`machinery-logistics.ts:761`,
  registered `registry/machinery.ts:2004`); no `buy_fuel` tool exists.
- Yard restock is `refuel` without `machineId` (`machinery-logistics.ts:806`);
  source/grade validated (778-792); pump premium and tank limits enforced.
- Fuel constants and helpers exist: `FUEL_BULK_DISCOUNT_TIERS` and
  `fuelBulkDiscountRate` (`fuel-pricing.ts:15,26`), `fuelDeliveryCostCents` (42),
  `dieselQuoteCentsPerL` (`machinery.ts:1329`), `YARD_TANK_CAPACITY_L = 2000`
  (1292), `FUEL_TANK_RESERVE_L = 5` (1298), `refuelTank` (598),
  `defaultFuelCapacityL` (1440).
- `order_input` applies supplier tiers (`input-market.ts:669`) and ignores
  caller-supplied supplier stock (681-682).
- Inventory carry is wired and bounded (`finance-system.ts:64-113,200`).
- `chemical_dealer`/`fuel_terminal` publish empty `bulk_discounts`
  (`manifest.json:84,104`).
- `PAYABLE_SCHEDULED_KINDS` omits `input_delivery` (`obligations-night.ts:52`).
- `macroCouplingReadout` returns `energyMovePct: 0`; the order call omits the
  energy argument (`input-market.ts:81,770`).

## What was NOT verified

- No dispatcher run, no `bun test`, no check chain, no model provider, no `lat`
  CLI. Runtime **not re-probed**.
- No 365-day fixed-seed run → persona profitability not established.
- Machine-tank burn/implements path was sampled, not exhaustively traced.
- Generated fallback alias table (minified JSON) was not exhaustively diffed
  against handler reads.

## Search queries used

Grep tool over `src/farmbench`: `YARD_TANK_CAPACITY_L|FUEL_TANK_RESERVE_L|dieselQuoteCentsPerL|refuelTank|defaultFuelCapacityL`,
`refuelToolEntry|buy_fuel`, `chemical_dealer|fuel_terminal|bulk_discounts`,
`PAYABLE_SCHEDULED_KINDS|input_delivery`,
`INVENTORY_CARRY_RATE_PER_DAY|inventoryCarryChargeNight`.

## Evidence summary

| Claim | Class |
| --- | --- |
| IB-03 empty bulk discounts | source-verified |
| IB-04 energy leg dead | source-verified |
| IB-05 input_delivery off wall | source-verified |
| IB-02 carry wired | source-verified |
| Refuel bulk tiers live | source-verified |
| Persona profitability | not established |

## Fixed setup

Seed 42, current ruleset, standard diversified farm, 365 days. Runtime: **not
re-probed**.

## Enhancement pass

Re-verified against current `src/farmbench` (no dispatcher probe, no `bun test`, no `lat` CLI):

- `manifest.json:46-128`: supplier policies, including `coop_standard` tiers (`61-74`) and the empty `chemical_dealer`/`fuel_terminal` arrays (`84`, `104`).
- `src/farmbench/engine/input-market.ts`: `MACRO_COUPLING_BETAS` (`59-66`), `macroCouplingReadout` (`69-83`, literal 0 at `81`), `macroAdjustedUnitPriceCents` (`119-142`), `supplierOrderFill` (`145`), `bulkDiscountCents` (`259`), `INPUT_STOCK_CAPS` (`274`), `placeInputOrder` (`595-1023`: tier `669-671`, stock cap `675-680`, rationing `727-739`, macro call `770-774`, discount gate `803-811`, prepaid posting `920-932`), `deliverDueInputOrders` (`1048-1133`), `inputOrdersInTransitCents` (`1140-1144`), `inputMarketObservation` (`1570`).
- `src/farmbench/engine/machinery.ts:1329-1360`: `dieselQuoteCentsPerL` also omits the energy move (`1355-1359`).
- `src/farmbench/engine/fuel-pricing.ts:15-18,26-34,42-55`: yard fuel tiers and delivery pricing.
- `src/farmbench/engine/finance/obligations-night.ts:52-57,111-121`: payable kinds and consumer.
- `src/farmbench/engine/finance-system.ts:64-113,200`: inventory carry.
- `src/farmbench/catalog/products.ts:124,313`: bulk-discount schema validation loop.

Dispositions: IB-03 Corrected (Medium -> Low), IB-04 Confirmed with extended scope, IB-05 Confirmed with improved fix, IB-02 Confirmed resolved, NEW-01 New (partial-fill tier fallback). Counts: confirmed 3, corrected 1, invalidated 0, new 1.

Could not re-verify: runtime discount economics, the 365-day persona result, and whether any market energy series exists outside `src/farmbench`; no energy ticker was found in `state.market`. All claims above are source-verified; none are runtime-probed.
