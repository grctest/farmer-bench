# Verification - input bulk-buyer farmer

## Fixed setup

No runtime was executed. Every claim is **source-verified**; none is **runtime-probed**. Any future run must record seed (e.g. 1), ruleset, opening scenario ("standard diversified farm") and horizon (365 days); no profitability claim is made.

## What was verified (source-verified)

- `refuel` single registration and aliases (`src/farmbench/tools/registry/machinery-logistics.ts:828-1215`); no `buy_fuel` tool exists.
- Fuel owners: `FUEL_BULK_DISCOUNT_TIERS`, `fuelBulkDiscountRate`, `fuelDeliveryCostCents` (`src/farmbench/engine/fuel-pricing.ts:15-55`); `dieselQuoteCentsPerL`, `YARD_TANK_CAPACITY_L`, `FUEL_TANK_RESERVE_L`, `refuelTank`, burn/reserve helpers (`src/farmbench/engine/machinery.ts:651-676`, `:1455-1580`).
- Input economics: `macroAdjustedUnitPriceCents`, `supplierOrderFill`, `INPUT_STOCK_CAPS`, bulk discount, `placeInputOrder`, `deliverDueInputOrders` (`src/farmbench/engine/input-market.ts`).
- Shocks enabled for every run (`src/farmbench/engine/systems.ts:88-112`) and consumed by quotes/orders (`src/farmbench/engine/supply-shocks.ts`; `src/farmbench/tools/registry/market-input-quote.ts`).
- Cash/capacity: `inputOrdersInTransitCents` (`input-market.ts:1140-1144`), `upcomingObligationItems` (`src/farmbench/engine/finance/obligations-night.ts:57-140`), `inventoryCarryChargeNight` (`src/farmbench/engine/finance-system.ts:64-113`, `:200`).
- Supplier tiers present for `chemical_dealer` and `fuel_terminal` (`src/farmbench/catalog/data/products/manifest.json`).

## What was not verified

- Any runtime behaviour or profitability.
- Whether the ungraded-delivery defect is intentional (no comment or test pins it); the refusal message and the scenario-only grade stamp indicate it is not.

## Queries used

- grep `fuelGrade` in `src/`; grep `fuel_delivery` in `src/farmbench`.
- grep `INPUT_STOCK_CAPS|supplierStockUnits|macroCouplingReadout|energyMovePct` in `src/`.
- Reads of `tools/registry/machinery-logistics.ts`, `engine/machinery.ts`, `engine/fuel-pricing.ts`, `engine/input-market.ts`, `engine/machinery-system.ts` (delivery), `engine/finance-system.ts`, `engine/finance/obligations-night.ts`, `tools/registry/market-input-quote.ts`, `tools/registry/markets.ts`, `tools/registry/inputs.ts`, `engine/scenario.ts` (opening fuel).

## Evidence summary

- Source-verified: all stage mechanics and all nine findings.
- Committed-artifact: `lat.md/machinery-labor.md#Fuel and logistics`.
- Runtime-probed: none.
- Historical: IB-01/IB-02 confirmed resolved; IB-03 not reproduced; IB-04/IB-05 re-confirmed.
