# Findings and fixes — input bulk-buyer farmer (v4)

All 13 v3 findings were re-verified against current source. **One fix landed with a residual (F-05); the other twelve remain still-open.** No finding is NEW or REGRESSED. Severity-ranked; every fix names the current file and symbol. The only runtime probe re-run was the `get_input_market` caller-echo check; other items are source-verified, runtime not re-probed.

## Findings at a glance

| ID | Severity | Status | Evidence |
|---|---|---|---|
| F-13 | Critical | still-open | `docs/reference/scripted-year-baseline.json`; `src/farmbench/engine/scoring.ts#computeNav` |
| F-01 | High | still-open | `src/farmbench/tools/registry/markets.ts:1215-1229` |
| F-04 | High | still-open | `src/farmbench/tools/registry/machinery-logistics.ts:534,595-625`; `machinery.ts:742-744` |
| F-09 | High | still-open | `src/farmbench/engine/systems.ts:81` |
| F-10 | High | still-open | `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS:533` |
| F-02 | Medium | still-open | `src/farmbench/engine/observe-views.ts:1757-1784` |
| F-03 | Medium | still-open | `src/farmbench/engine/input-market.ts:629-633` |
| F-05 | Medium | FIXED (residual) | `src/farmbench/engine/machinery-system.ts:245-259`; `machinery-logistics.ts:311,440` |
| F-07 | Medium | still-open | `src/farmbench/catalog/data/products/manifest.json` |
| F-11 | Medium | still-open | `src/farmbench/engine/finance/obligations-night.ts:46-50` |
| F-06 | Low | still-open | `src/farmbench/tools/registry/machinery-logistics.ts:534` vs `machinery.ts:732-733` |
| F-08 | Low | still-open | `src/farmbench/engine/input-market.ts:239,544` |
| F-12 | Low | still-open | `src/farmbench/engine/input-market.ts:975` |

## F-13 — Critical — still-open — No NAV divergence from timing; no profitability floor

**Evidence.** No carrying cost, shocks off in standard, yard fuel on a fixed price, and inputs booked at cost mean the three purchase policies have no modeled divergence. The v3 1,460-tick three-policy probe (identical NAV) was not re-run; the structural reasons are verified in current source. `docs/reference/scripted-year-baseline.json` seed 1: `profitCents:-478835`, `profitable:false`; seed 2 profitable. `lat.md/agent-readiness.md#Final remediation pass` keeps fixed-cost/yield calibration open externally.

**Fix.** Land F-09/F-04/F-10 first, add a replacement-value mark for remaining inputs, then resolve calibration and a reviewed profitability floor via the validity gates; re-baseline the reference year. Do not invent constants.

## F-01 — High — still-open — `get_input_market` is a caller-argument calculator

**Evidence.** `src/farmbench/tools/registry/markets.ts:1215-1229`: `inputAvailability(numberArg(input,'stock'...), ...)` and `bulkDiscountCents(numberArg(input,'unitPriceCents'...), ...)`, returning `{available, discountCents}`. Probe returned `{available:50, discountCents:250}` from caller args. (Handler moved from v3's `:1620` to `:1208`; finding unchanged.)

**Fix.** Read `context.catalog.products` + `supplier_policies` and reuse a state-grounded quote helper extracted from `placeInputOrder`; return real unit prices, macro move, bulk tier, cap headroom, and rationing. Never derive price from caller args.

## F-04 — High — still-open — Yard bulk fuel bypasses macro and shock pricing

**Evidence.** `src/farmbench/tools/registry/machinery-logistics.ts#scheduleFuelDelivery:534` and `#orderYardFuel:595-625` use fixed `DIESEL_PRICE_CENTS_PER_L=120` + `FUEL_DELIVERY_FEE_CENTS_PER_L=15` (`src/farmbench/engine/machinery.ts:742-744`), ignoring `supplyShockPriceMultiplier` and the commodity move. `order_input` diesel uses the catalog price with macro — two divergent prices.

**Fix.** Share one macro/shock-aware quote between `placeInputOrder` and the yard-fuel path; remove the fixed base or make it the catalog fallback.

## F-09 — High — still-open — Supply shocks `realism_v1`-only

**Evidence.** `src/farmbench/engine/systems.ts#catalogSystemOptions:69-103` (gate `:81`) returns `{}` unless `rulesetId === 'realism_v1'`; `createSupplyShockSystem` (`src/farmbench/engine/supply-shocks.ts:309`) therefore never runs in standard. `createRun` (`facade.ts:263`) shares this path.

**Fix.** Wire the shock system into standard (or add an explicit shock-exposure run-config knob), initialize the seam, and pass comparability/golden review.

## F-10 — High — still-open — No inventory carrying cost

**Evidence.** No holding charge in `src/farmbench/engine/credit.ts` or Night finance passes; only the forced-liquidation haircut table `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS:533` (used at `:590,619,680`).

**Fix.** Add a bounded Night pass debiting a provisional per-lot-per-day carry cost for input/diesel lots, register it in `createFinanceSystem` with a new hash-ordered slot (golden review required).

## F-02 — Medium — still-open — Observation lacks price/stock/macro/shock fields

**Evidence.** `src/farmbench/engine/observe-views.ts#buildObservation` `allAlerts` (`:1757-1784`) has no supply-shock or input-price block; no warning before a stockout. (Builder moved from v3's `observe.ts:643`.)

**Fix.** Add a bounded `inputMarket` block and `supplyShock` alerts naming `get_supply_shocks`/affected categories.

## F-03 — Medium — still-open — Energy leg of macro coupling dead

**Evidence.** `src/farmbench/engine/input-market.ts:629-633` calls `macroAdjustedUnitPriceCents` without `energyMovePct`, so the `energy` weights in `MACRO_COUPLING_BETAS` (`:41`) are never applied. The helper's parameter defaults to 0 (`:88`).

**Fix.** Add a priced energy index and pass `energyMovePct`, or remove the dead betas and correct `lat.md/machinery-labor.md`.

## F-05 — Medium — FIXED (residual) — `FUEL_TANK_RESERVE_L` no longer dead

**Evidence.** `src/farmbench/engine/machinery.ts:749` defines the constant. Production callers now exist: `src/farmbench/engine/machinery-system.ts:245-259` uses it in the dry-tank test and exposes the reserve boundary, and `src/farmbench/tools/registry/machinery-logistics.ts:311,440` publish `fuelReserveL` in refuel results. **Residual:** the code comment (`machinery-system.ts:247-251`) explicitly treats the last 5 L as spendable pickup dregs, so a protective floor that prevents burning into the reserve is still absent.

**Fix (residual).** If a real reserve floor is intended, cap burn at `tankBefore - FUEL_TANK_RESERVE_L` and expose a low-reserve warning; otherwise document the dregs interpretation in `lat.md/machinery-labor.md` and close this item.

## F-07 — Medium — still-open — Chemical/fuel suppliers have no bulk tiers

**Evidence.** `src/farmbench/catalog/data/products/manifest.json` grants `bulk_discounts` only to `coop_standard`; `chemical_dealer` and `fuel_terminal` have none.

**Fix.** Add tiers to those suppliers if the persona is meant to arbitrage chemicals/fuel, or narrow the persona scope.

## F-11 — Medium — still-open — Bulk buys excluded from payable wall

**Evidence.** `src/farmbench/engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS:46-50` = `{contractor_booking, lease_payment, coop_capital_call}`; orders are prepaid at purchase in `input-market.ts#placeInputOrder`.

**Fix.** Add optional post-delivery terms and include them in the payable wall, or document that bulk inputs are always prepaid.

## F-06 — Low — still-open — Yard-fuel funds check uses gross

**Evidence.** `src/farmbench/tools/registry/machinery-logistics.ts:534` checks `litres*(120+15)` while the actual charge is discounted via `src/farmbench/engine/machinery.ts#fuelDeliveryCostCents:732-733`.

**Fix.** Check the actual discounted charge.

## F-08 — Low — still-open — Thresholds trivial versus caps

**Evidence.** Tiers at 10/25/50 units versus `INPUT_STOCK_CAPS` (`input-market.ts:239`, applied at `:544`) up to 20,000,000; caps never bind.

**Fix.** Calibrate caps/thresholds or document as provisional.

## F-12 — Low — still-open — `inputOrdersInTransitCents` unused

**Evidence.** `src/farmbench/engine/input-market.ts#inputOrdersInTransitCents:975` is defined with no observation caller (repository-wide symbol search finds only the definition).

**Fix.** Surface it in `Observation.cashFlow`.

## v3 findings now closed by applied fixes

- **F-05 (partial)** — `FUEL_TANK_RESERVE_L` gained production callers in `machinery-system.ts`/`machinery-logistics.ts` post-v3; counted FIXED-with-residual above, not fully closed.

No other v3 finding for this scenario was closed. The V3 findings remediation pass (CHANGELOG.md; `lat.md/agent-readiness.md#V3 findings remediation`) covered birth years, lot quantization, plan amendments, auction fees, `bin_entry`, notice ids, winterisation, spray residues, and VRI/ET/frost/protected-crop/FSA-tax-lender/crew/value-added wiring — none touch bulk input/fuel pricing, shock gating, carrying cost, or input-market observation.

## Verification limits

One fixed-seed probe confirmed the `get_input_market` caller-echo. The 1,460-tick three-policy NAV comparison and all shock/fuel/cash-flow claims are **source-verified, runtime not re-probed**; catalog-tier claims are verified from catalog files. No live model provider was used.
