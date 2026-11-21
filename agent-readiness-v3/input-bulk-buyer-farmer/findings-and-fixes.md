# Findings and fixes - input bulk-buyer farmer (v3)

Severity-ranked. This is a new prompt (65) with no v1/v2 folder, so there are no prior findings to re-status; every mechanically broken item is NEW, and the one known external-data/item is marked still-open.

## Critical

### F-13 - Full-year NAV is identical for bulk-early, late-buy, and no-buy; no profitability floor (still-open, confirmed current)

Seed-1, 1,460 ticks, three purchase policies all ended at `navCents = 21,178,013` (opening 26,586,000c, ~$54,080 loss). Input purchases book at cost, shocks are off, and there is no carrying cost, so timing cannot affect NAV. This is the post-v2 calibration/product-decision item in `lat.md/agent-readiness.md#Agent readiness audits#Final remediation pass (current implemented state)`.

Fix: wire shocks into standard (F-09) and yard-fuel pricing (F-04); add inventory carrying cost and a replacement-value mark for remaining inputs; then resolve fixed-cost/yield calibration and a profitability floor via the V1-V9 gates (`lat.md/validity.md#Validity#Publication gates`). Files: `src/farmbench/engine/scoring.ts#computeNav` (`:163-213`), `src/farmbench/engine/systems.ts#catalogSystemOptions`, `src/farmbench/engine/finance/` (new Night pass).

## High

### F-01 - `get_input_market` is a caller-argument calculator, not an observation (NEW)

`src/farmbench/tools/registry/markets.ts:1620` handler uses caller `stock/requested/unitPriceCents/threshold/...` and returns computed `available`/`discountCents` with no state read. Seed-1 probe returned arbitrary `{"available":100,"discountCents":300}`.

Fix: read `context.catalog.products` + `supplier_policies` and reuse a pure quote helper extracted from `src/farmbench/engine/input-market.ts#placeInputOrder`; return real unit prices, macro move, bulk tier, cap headroom, and rationing. Never derive price from caller args.

### F-04 - Yard bulk fuel bypasses macro and shock pricing (NEW)

`src/farmbench/tools/registry/machinery-logistics.ts#scheduleFuelDelivery` (`:454`) and `#orderYardFuel` (`:530`) price diesel from fixed `DIESEL_PRICE_CENTS_PER_L=120` + `FUEL_DELIVERY_FEE_CENTS_PER_L=15` (`src/farmbench/engine/machinery.ts:588-590`), ignoring commodity move, `supplyShockPriceMultiplier`, and supplier shocks. `order_input` diesel uses catalog 118c/L with macro - two divergent prices.

Fix: share one macro/shock-aware quote between `placeInputOrder` and the yard-fuel path; remove the fixed base or make it the catalog fallback.

### F-09 - Supply shocks gated behind `realism_v1`; absent in scoring runs (NEW)

`src/farmbench/engine/systems.ts#catalogSystemOptions` (`:68`) returns `{}` unless ruleset is `realism_v1` (`:75-77`), so `createSupplyShockSystem` never runs in standard. `createRun` (`src/farmbench/engine/facade.ts:90`, gate at `:242`) and dispatcher session (`:388`, `:414`) share this. Seed-1: `state.supplyShocks === undefined`, `get_supply_shocks` empty. No shocks, rationing, strikes, or revalidation in standard.

Fix: wire the shock system into standard (or add an explicit shock-exposure run-config knob), initialize the seam, and pass through the comparability/golden review required by `lat.md/design-decisions.md#Design decisions#Comparability contracts`.

### F-10 - No carrying cost of input/diesel inventory (NEW)

No inventory-holding charge in `src/farmbench/engine/credit.ts` or the Night finance passes; only a 15% forced-liquidation haircut on inventory (`src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`, `:325-356`). Holding bulk stock is free.

Fix: add a bounded Night pass debiting a provisional per-lot-per-day carry cost for input/diesel lots, register it in `src/farmbench/engine/finance-system.ts#createFinanceSystem` with a new hash-ordered slot (golden review required).

## Medium

### F-02 - `buildObservation` lacks price/stock/macro/shock fields (NEW)

`src/farmbench/engine/observe.ts#buildObservation` (`:643`) has no `supplyShock` reference and no input-price/macro block; no warning before a stockout.

Fix: add a bounded `inputMarket` block and `supplyShock` alerts naming `get_supply_shocks`/affected categories.

### F-03 - Energy leg of macro coupling is always 0 (NEW)

`src/farmbench/engine/input-market.ts#placeInputOrder` calls `macroAdjustedUnitPriceCents` at `:624-628` without `energyMovePct`, so all `MACRO_COUPLING_BETAS.*.energy` (`:36`) are dead; diesel energy beta 0.6 never applies.

Fix: add a priced energy index and pass `energyMovePct`, or remove the dead betas and correct `lat.md/machinery-labor.md#Machinery, labor, and stores#Inputs and upkeep`.

### F-05 - `FUEL_TANK_RESERVE_L` defined but unused (NEW)

`src/farmbench/engine/machinery.ts:595` has no production caller; burn marks a tank dry at 0 (`src/farmbench/engine/machinery-system.ts:158-168`). No reserve floor behavior.

Fix: cap burn at `tankBefore - FUEL_TANK_RESERVE_L` and expose a low-reserve warning.

### F-07 - Chemical/fuel suppliers have no bulk tiers (NEW)

`src/farmbench/catalog/data/products/manifest.json` gives `bulk_discounts` only to `coop_standard`; `chemical_dealer` and `fuel_terminal` have none. Seed-1: herbicide 60 L -> 0 discount.

Fix: add tiers to those suppliers if the persona is meant to arbitrage chemicals/fuel, or narrow the persona scope.

### F-11 - Bulk buys excluded from payable wall; all prepaid (NEW)

`src/farmbench/engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS` (`:46-50`) omits `input_delivery`/`fuel_delivery`; orders prepaid at purchase (`input-market.ts:687-696`, `:768-780`). No supplier-credit decision.

Fix: add optional post-on-delivery terms and include them in the payable wall, or document that bulk inputs are always prepaid.

## Low

### F-06 - Yard-fuel funds check uses undiscounted gross (NEW)

`src/farmbench/tools/registry/machinery-logistics.ts:552` checks `litres*(120+15)` while `:476` charges discounted `fuelDeliveryCostCents`. Fix: check the actual discounted charge.

### F-08 - Bulk thresholds trivial versus stock caps (NEW)

Tiers at 10/25/50 units (`manifest.json`) versus `INPUT_STOCK_CAPS` (`src/farmbench/engine/input-market.ts:234`) up to 20,000,000; caps never bind. Fix: calibrate caps/thresholds or document as provisional.

### F-12 - `inputOrdersInTransitCents` unused by observation (NEW)

`src/farmbench/engine/input-market.ts:965` has no caller. Fix: surface it in `Observation.cashFlow`.

## Verified working (not findings)

Bulk input ordering with honest partial fills and forward delivery (`input-market.ts#placeInputOrder`, `inputs.ts#order_input`); co-op bulk tiers; macro commodity-leg quoting (seed-1 probe: corn -6.09% moved all indexed quotes); yard-fuel 2%/5% tiers, 2,000 L cap and next-morning settlement (`machinery-logistics.ts`, `machinery-system.ts#deliverDueFuel`); weight-uplift burn on refueled machines (`machinery-system.ts#regimeFuelUplift`); `pendingInputs` and obligations reads. These mechanics are implemented in the current tree; the gaps above are economic wiring, observability, and calibration, not missing CRUD.

## Verification commands used

`/workspace/.tools/bun` with `createRun({ seed: '1' })` -> `createSession` -> `invokeTool` probes: opening/availability/orientation, macro movement over 60 days, bulk input fills/supplier caps, fuel tiers/capacity, obligations, and a 1,460-tick three-policy NAV comparison. No live model provider was used.
