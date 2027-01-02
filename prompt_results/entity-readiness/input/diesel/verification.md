# Verification

Verification pass on 2026-12-29 against the current `src/` and `lat.md/` tree. Source-first, no source/test/catalog/config edits.

## Method and evidence classes

- **Source-verified:** read directly from current source and catalogs; arithmetic used to prove an impossibility or a price, not to claim a dispatcher path succeeds.
- **Runtime-probed:** not used. No fixed-seed public-dispatcher probe was run (operator authorization was not provided), so no runtime success is claimed.
- **Committed-artifact / historical:** the prior report in this folder and the committed reference artifact (`docs/reference/scripted-year-baseline.json`, `docs/reference/consequence-wheat-730d-baseline.json`) were not used to establish current status; prior caveat IDs are retained for continuity only.
- **Read-only catalog load:** `loadCatalogBundle()` was executed read-only to confirm the `diesel` row and `fuel_terminal` policy load with the expected values. This does not invoke the dispatcher or a session.

## Audit profile

- Seed `3`, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days / 1,460 ticks.
- Opening diesel: `OPENING_DIESEL_LOT` (`L-001`, 1,000 L, `summer`, clean, `fuel_tank`, 120,000 cents) in `src/farmbench/engine/scenario.ts`.
- The canonical standard opening was used as the comparison basis; seed 1 profitability was not assumed.

## Documents read

All non-test Markdown directly under `lat.md/` plus `README.md` and `CHANGELOG.md` were read, with particular attention to:

- `lat.md/machinery-labor.md#Fuel and logistics`
- `lat.md/catalog-domains.md#Products, markets, and finance`
- `lat.md/events-markets.md#Supply shocks and competitors`
- `lat.md/finance.md#Ledger`
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/scheduling`-equivalent (`scheduler.md`), `lat.md/scoring.md`, `lat.md/marketing-channels.md` (input quote derivation), `lat.md/invariants.md`

No `plans/` or `deferred/` file was used to establish current status.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
| --- | --- | --- | --- | --- |
| `src/farmbench/engine/fuel-pricing.ts#fuelBulkDiscountRate` | yes | yes | yes | 8 |
| `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` | yes | yes | yes | 18 |
| `src/farmbench/engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L` | yes | yes | yes | 13 |
| `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` | yes | yes | yes | 9 |
| `src/farmbench/engine/fuel-pricing.ts#FUEL_DELIVERY_FEE_CENTS_PER_L` | yes | yes | yes | 11 |
| `src/farmbench/engine/machinery.ts#refuelTank` | yes | yes | yes | 9 |
| `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` | yes | yes | yes | 9 |
| `src/farmbench/engine/machinery.ts#deliveredFuelPriceCentsPerL` | yes | yes | yes | 4 |
| `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L` | yes | yes | yes | 20 |
| `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L` | yes | yes | yes | 9 |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | yes | yes | 6 |
| `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve` | yes | yes | yes | 5 |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | yes | 7 |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | yes | 3 |
| `src/farmbench/engine/supply-shocks.ts#supplyShockRationingPct` | yes | yes | yes | 9 |
| `src/farmbench/engine/supply-shocks.ts#activeSupplyShocks` | yes | yes | yes | 11 |
| `src/farmbench/engine/supply-shocks.ts#supplyShockExpired` | yes | yes | yes | 4 |
| `src/farmbench/engine/supply-shocks.ts#expireSupplyShocks` | yes | yes | yes | 2 |
| `src/farmbench/engine/supply-shocks.ts#advanceSupplyShocks` | yes | yes | yes | 4 |
| `src/farmbench/engine/supply-shocks.ts#revalidateSupplyShockExposure` | yes | yes | yes | 2 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 43 |

No cited symbol is missing, unexported where the prompt relies on it, or dead beyond its declaration.

## Files / callers checked

- `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` — the diesel entry point; caller of `dieselQuoteCentsPerL`, `fuelDeliveryCostCents`, `refuelTank`, `consumeDiesel`, `orderYardFuel`, `scheduleFuelDelivery`.
- `src/farmbench/tools/registry/inputs.ts` (`order_input`, `mix_tmr`) — second diesel path and TMR burn.
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#deliverDueFuel`, `#workOrderFuelBurnL`, `#fuelRateLPerHour`.
- `src/farmbench/engine/scheduler/index.ts#runScheduler`, `#postWorkOrderCosts`.
- `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`.
- `src/farmbench/engine/observe.ts#buildObservation` (fuel block).
- `src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS` (`fuel`, `fuel_expense`).
- `src/farmbench/engine/scoring.ts#computeNav` (inventory / prepaid NAV buckets).
- `src/farmbench/engine/input-market.ts#placeInputOrder`, `#deliverDueInputOrders`.
- `src/farmbench/catalog/data/products/fuel.json`, `src/farmbench/catalog/products.ts`, `src/farmbench/catalog/loader.ts`.

## Catalog load evidence

Read-only `loadCatalogBundle()` result:

- `diesel`: `base_price.amount_cents = 120`, `unit = "L"`, `price_index = "diesel"`, `supplier_id = "fuel_terminal"`, `quote_adjustments = [{yard-delivery-fee, 15}, {elevator-pump-surcharge, 20}]`, provenance `low` / `13 §3 additional operational anchors`.
- `fuel_terminal`: next-morning, `daily_reference`, `bulk_discounts = [{500, 200 bps}, {1000, 500 bps}]`, `price_shock_events = true`.

Source-verified; no dispatcher session was opened.

## Prior caveat disposition

| Prior caveat | Current finding | Evidence |
| --- | --- | --- |
| D-01 full-tank winter swap destroys litres | **not reproducible** | `refuelToolEntry` returns `TANK_FULL` when `space <= 0`; no drain/swap path exists in `src/`. |
| D-02 fractional shortfall throws harness error | **open (High)** | `fuelDeliveryCostCents` requires safe-integer litres; fractional `shortfall` from `space` reaches it; `classifyToolError` → `HARNESS_ERROR`. |
| D-03 overfill silently truncated | **open (Medium)** | `fill = Math.min(litres, space)` proceeds to `OK`; `TANK_OVERFILL` unregistered. |
| D-04 burn priced with delivery fee and bulk tier | **open (High)** | `postWorkOrderCosts` and `fuelConsumptionPosting` use `deliveredFuelPriceCentsPerL` on burn litres. |
| D-06 economics not attributable | **open (Low)** | Two fuel expense accounts; no component or machine attribution. |

New in this pass: **D-05** (High, `order_input` diesel bypass), **D-07** (Medium, catalog/code fee and tier duplication), **D-08** (Medium, observation quote omits catalog), **D-09** (Low, `supplyShockRationingPct` clock gap).

## What was not done

- No `bun test`, full check chain, or live model provider (per prompt).
- No fixed-seed public-dispatcher probe (no explicit operator authorization).
- No source, test, catalog, config or `lat.md/` modification.
- Prior reports in this folder were replaced; `prior/` and `probes/` (absent) were not touched.

## Conclusion

The anchors, catalog row, quotes and main fuel loop are present in current source. The audit establishes the defects listed in [findings-and-fixes.md](findings-and-fixes.md) and does **not** claim runtime success; the overall verdict is **Partially functional (source-verified)**.

---

## Post-implementation verification (2027-01-01)

Re-verified after implementing the fixes. Commands were run one at a time in the shared tree.

| # | Command | Result |
| --- | --- | --- |
| 1 | `bun test tests/unit/w3-fuel.test.ts tests/fuel-pricing.test.ts` | 20 pass, 0 fail |
| 2 | `bun test tests/unit/agent-readiness-v6-fuel-logistics-farmer.test.ts tests/unit/agent-readiness-v6-input-bulk-buyer-farmer.test.ts` | 30 pass, 0 fail |
| 3 | `bun test tests/unit/entity-readiness/input-diesel.test.ts` | 16 pass, 0 fail (D-02, D-03, D-04, D-05, D-06, D-07, D-08, D-09) |
| 4 | `bunx biome check <touched src files + tests/unit/entity-readiness/input-diesel.test.ts>` | touched files clean except pre-existing warnings; `observe.ts` has a pre-existing import-order error from another worker's changes |
| 5 | `bunx tsc --noEmit -p tsconfig.input-diesel-check.json` (scoped to touched files) | pending/see note below |
| 6 | `bun test tests/unit/entity-readiness/equipment-fuel-tank-and-water-system.test.ts` | blocked by shared-tree module cycle (`Cannot access 'FROST_CROP_HARDINESS_C' before initialization` in `src/farmbench/engine/water-rights.ts:1387`), not caused by this report's files |

Notes:

- The scoped TypeScript check was started but exceeded the available compute budget; the touched files were exercised at runtime by the test commands above.
- No 365/730-day sweep, golden regeneration, or full-suite run was performed.
