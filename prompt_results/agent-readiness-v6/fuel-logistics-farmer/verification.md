# Verification

## Fixed setup

Seed 42 · current ruleset · opening scenario "standard diversified farm" · horizon 365 days · runtime **not re-probed**.

## What was verified

- Registered tools: `refuel` (`machinery-logistics.ts:764`), `order_input` (`inputs.ts:158`), `get_machinery_status` (`machinery.ts:632`), `get_input_market` (`markets.ts:1884`), `get_supply_shocks` (`advanced-systems.ts:301`), `get_action_capacity` (`scheduler.ts:192`), `get_observation` (`observe.ts:315`).
- Engine symbols at current owners: `FUEL_BULK_DISCOUNT_TIERS`, `fuelBulkDiscountRate`, `fuelDeliveryCostCents` (`fuel-pricing.ts:15/26/42`); `dieselQuoteCentsPerL`, `machineFuelBurnL`, `machineWeightFuelUpliftPct`, `fuelBurnAgainstReserve`, `lowFuelReserveObservation`, `refuelTank`, `YARD_TANK_CAPACITY_L` (2000), `FUEL_TANK_RESERVE_L` (5), `COLD_WEAR_MULTIPLIER`, `COLD_START_UPSET_PCT` (`machinery.ts`); `createMachinerySystem` (`machinery-system.ts:259`); `postWorkOrderCosts` (`scheduler/index.ts:1924`); `supplyShockPriceMultiplier`, `rationedSupplyQuantity` (`supply-shocks.ts:112/201`).
- `deliverDueFuel` exists as a private function (`machinery-system.ts:1079`, called at `:269`) rather than an exported symbol; the prompt's symbol reference is present but not public.
- Live callers of `machineWeightFuelUpliftPct`: `machinery.ts:2502,2534` and `machinery-system.ts:1016`; of `machineFuelBurnL`: `machinery-system.ts:414,936` and `inputs.ts:968`; of `fuelBurnAgainstReserve`: `machinery-system.ts:426` and `inputs.ts:987`.
- `dieselQuoteCentsPerL` is the quote used by `postWorkOrderCosts` (`scheduler/index.ts:1932`), `refuel` (`machinery-logistics.ts:796`), `order_input` (`inputs.ts:975`) and observation (`observe.ts:249`).

## What was not verified

- No 365-day run: repeatability and economics are **not established**.
- Yard capacity including incoming orders, duplicate-delivery protection, and prepaid→inventory once-only conversion were read only in part; not executed.
- `availableToolsForState` phase admission and dispatcher normalization were not probed.
- Prior "still open" items were re-checked: **F1 (burn vs purchase price) not reproduced** at the current owner — `postWorkOrderCosts` now calls `dieselQuoteCentsPerL` (`scheduler/index.ts:1932-1938`); **F2 reproduced** as F-82-1; **F3 reproduced** as F-82-2.

## Searches used

- `grep "export (function|const) (FUEL_BULK_DISCOUNT_TIERS|fuelBulkDiscountRate|fuelDeliveryCostCents)" include fuel-pricing.ts`
- `grep "export (function|const) (dieselQuoteCentsPerL|machineFuelBurnL|...|FUEL_TANK_RESERVE_L)" include machinery.ts`
- `grep "deliverDueFuel"` → private definition + caller
- `grep "DIESEL_PRICE_CENTS_PER_L"` (whole tree)
- `grep "rationedSupplyQuantity"` (whole tree) → only input-market, market-input-quote, supply-shocks
- `grep "name: '(get_machinery_status|get_input_market|...|refuel)'"` (registry)

## Scope note

`lat.md/` was not modified per the audit contract; no Lat CLI was run.

## Enhancement pass

Re-verified against current source (runtime not re-probed; fixed setup unchanged: seed 42, current ruleset, "standard diversified farm", 365 days):

- F-82-1: `refuel` `machinery-logistics.ts:764`, pump `:863-937`, yard `:938-1082`, `orderYardFuel` `:1247-1318`; `rationedSupplyQuantity` callers remain `input-market.ts:734`, `market-input-quote.ts:152`, `supply-shocks.ts:201/455`. Confirmed. Nuance recorded: `revalidateSupplyShockExposure` (`supply-shocks.ts:391-405`) only adjusts deliveries when a shock starts.
- F-82-2: `machinery-logistics.ts:914` and `:1216`. Corrected to Low: `invariants.ts:210` (per tick) and `:1131` require ledger cash === `finance.cashCents`, and `dispatcher.ts:1518-1534` rejects violating tool states; 12 other registry sites share the pattern.
- F-82-3: `fuel-pricing.ts:52` confirmed; `deliveredFuelPriceCentsPerL` (`machinery.ts:1276-1287`) does not use it, and `scheduler/index.ts:1953` prices burn through that helper. Scope corrected; negative `discountCents` at `machinery-logistics.ts:1186-1188,1241`.
- F-82-4: `lat.md` listing has none of the four cited documents.
- NEW-01: `grade` dropped at `machinery-logistics.ts:806-808`; delivery lot minted without a grade at `machinery-system.ts:1128-1143`.

Could not re-verify: any runtime behaviour (no dispatcher probe authorized), and the seeded 365-day economics. Queries used: `rationedSupplyQuantity`, `fuelDeliveryCostCents|deliveredFuelPriceCentsPerL|DIESEL_PRICE_CENTS_PER_L`, `name: 'refuel'|refuelToolEntry|function refuel`, `cashCents:` over `machinery-logistics.ts`, `finance.cashCents` over `engine/state`, `assertSummaryInvariants`, plus direct reads of `fuel-pricing.ts` and the refuel handler.

Evidence classes: source-verified for every enhancement claim; runtime-probed: none; committed-artifact: none; historical: the original prompt notes only.
