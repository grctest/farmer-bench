# Verification

Re-derived from current source on 2026-12-29 against `src/farmbench` and `lat.md/`. No runtime probe was executed.

## 1. Evidence classes used

| Class | Count | Meaning in this report |
|---|---|---|
| `source-verified` | all current claims | Read directly from `src/farmbench` at the cited symbol, with published constants evaluated arithmetically where noted. |
| `committed-artifact` | 1 | `docs/reference/scripted-year-baseline.json` (seeds 1–3) is cited as dated evidence only, not as proof of today's behaviour. |
| `runtime-probed` | 0 | No fixed-seed dispatcher probe was authorized or run. |
| `historical` | 0 | Prior reports used only for finding-ID leads. |

## 2. Evidence gates

| Gate | Status | Notes |
|---|---|---|
| Files read | all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md` | Treated `tool-catalog.md`, `tool-plumbing.md`, `tools.md` as the current implementation map; did not read `plans/` or `deferred/`. |
| Source walk | `TOOL_REGISTRY` → `exportToolSchemas` / `providerVisibleTools` → `availableToolsForState` → `normalizeToolArgKeys` / `validateToolArgs` → `invokeTool` / `invokeToolCore` → handler → engine → Night → observation → ledger/NAV → invariants | Completed for all 7 stages. |
| Prompt anchors | 43 cited symbols + 3 new `finance-system.ts` symbols checked | All present; all exported except private `inventoryCarryChargeNight` (module-internal, wired in `createFinanceSystem`). |
| `lat.md` references | 15 used | All files and headings exist. |
| Line numbers | leads only | Where prior reports cited lines, the current symbol was re-located. |

## 3. Source symbol anchors

| Anchor | File present | Symbol present | Exported |
|---|---|---|---|
| `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | yes | yes | yes |
| `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | yes | yes | yes |
| `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` | yes | yes | yes |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes |
| `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` | yes | yes | yes |
| `src/farmbench/engine/fuel-pricing.ts#fuelBulkDiscountRate` | yes | yes | yes |
| `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` | yes | yes | yes |
| `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` | yes | yes | yes |
| `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L` | yes | yes | yes |
| `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L` | yes | yes | yes |
| `src/farmbench/engine/machinery.ts#defaultFuelCapacityL` | yes | yes | yes |
| `src/farmbench/engine/machinery.ts#refuelTank` | yes | yes | yes |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | yes | yes |
| `src/farmbench/engine/machinery.ts#machineWeightFuelUpliftPct` | yes | yes | yes |
| `src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents` | yes | yes | yes |
| `src/farmbench/engine/input-market.ts#supplierOrderFill` | yes | yes | yes |
| `src/farmbench/engine/input-market.ts#INPUT_STOCK_CAPS` | yes | yes | yes |
| `src/farmbench/engine/input-market.ts#bulkDiscountCents` | yes | yes | yes |
| `src/farmbench/engine/input-market.ts#placeInputOrder` | yes | yes | yes |
| `src/farmbench/engine/input-market.ts#deliverDueInputOrders` | yes | yes | yes |
| `src/farmbench/engine/supply-shocks.ts#createSupplyShockSystem` | yes | yes | yes |
| `src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier` | yes | yes | yes |
| `src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity` | yes | yes | yes |
| `src/farmbench/engine/info-network.ts#adviceObservation` | yes | yes | yes |
| `src/farmbench/engine/systems.ts#createStandardSystems` | yes | yes | yes |
| `src/farmbench/engine/input-market.ts#inputOrdersInTransitCents` | yes | yes | yes |
| `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | yes | yes | yes |
| `src/farmbench/engine/finance.ts#accrueInterest` | yes | yes | yes |
| `src/farmbench/engine/credit.ts#creditDecision` | yes | yes | yes |
| `src/farmbench/engine/credit.ts#creditRatePct` | yes | yes | yes |
| `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | yes | yes | yes |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes |
| `src/farmbench/engine/scoring.ts#computeDetailedNav` | yes | yes | yes |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes |
| `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState` | yes | yes | yes |
| `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY` | yes | yes | yes |
| `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_MAX_CENTS_PER_NIGHT` | yes | yes | yes |
| `src/farmbench/engine/finance-system.ts#inventoryCarryChargeNight` | yes | yes | no (module-private, wired) |

## 4. Registry / dispatch parity checks (source-verified)

| Check | Result |
|---|---|
| `refuel`, `order_input`, `get_input_market` each registered exactly once in `TOOL_REGISTRY` | yes |
| No `buy_fuel` tool anywhere in `src/` | confirmed |
| `refuel` schema admits `machineId`, `litres`, `source`, `grade` (and aliases) | confirmed by exporting `exportToolSchemas()` |
| `order_input` schema admits `product`, `quantity`, `qty`, `supplier`, `deliveryDay`, `supplierStockUnits`, `saved_seed`, `germ_tested`, `refuge_acres`, `total_acres` | confirmed |
| `get_input_market` schema admits its declared lane filters; unsupported filter keys echoed in `ignoredArgs` | confirmed |
| `validateToolArgs` runs after `normalizeToolArgKeys`; invalid calls return structured `VALIDATION_ERROR` before any handler | confirmed in `dispatcher.ts#invokeToolCore` |
| `supplierStockUnits` caller argument ignored and echoed | confirmed in `placeInputOrder` `ignoredArgs` |
| Yard restock is `refuel` without `machineId` | confirmed (`orderYardFuel`) |

## 5. What passes (source-verified)

- **Prepaid → inventory settlement:** debit prepaid / credit cash, then debit inventory / credit prepaid; `prepaidExpenses` is valued at par in NAV.
- **Bulk discount tiers:** coop/chemical 10/25/50 → 4/7/10%; fuel 500/1,000 → 2/5%; computed on the fulfilled quantity.
- **Partial fill codes:** `OK`, `PARTIAL_FILL`, `STOCK_OUT`; insufficient funds refuse before any mutation.
- **Delivery and idempotency:** next-morning ETA, forward-buy date roll-over, late-delivery notice, duplicate lot guard.
- **Yard cap (refuel path):** 2,000 L checked against on-hand + incoming + request; `TANK_CAPACITY` refusal.
- **Machine tank limits:** catalog capacity / `defaultFuelCapacityL`, `TANK_FULL`, implement refusal, 5 L reserve floor.
- **Shock integration:** supply shocks enabled in standard, price multiplier applied to both read and order, rationing revalidates pending orders with cash refunds, strikes return `STOCK_OUT`.
- **Cash idioms:** operating-line rate via `operatingLineRateBps` and nightly `accrueInterest`; `creditDecision`/`creditRatePct`; shock-gated inventory carry.
- **Invariants:** duplicate scheduled/inventory ids, machine hovers check, input-delivery shape check.

## 6. What fails (open findings)

| ID | Severity | Claim |
|---|---|---|
| IB-F01 | High | `order_input` diesel is delivered ungraded and refused by `refuel`. |
| IB-F02 | High | `fuelDeliveryCostCents` floors the delivered quote at 120 c/L. |
| IB-F03 | High | `order_input` diesel bypasses the 2,000 L yard cap and the 15 c/L delivery fee. |
| IB-F04 | Medium | Energy macro beta is dead (`energyMovePct: 0`). |
| IB-F05 | Medium | `input_delivery` absent from `PAYABLE_SCHEDULED_KINDS`. |
| IB-F06 | Medium | `observation.logistics.pendingInputs` filters a non-existent `input_order` kind. |
| IB-F07 | Medium | Neutral-standing orders are always 10% short and emit a misleading rationing notice. |
| IB-F08 | Medium | No invariant caps total yard diesel at 2,000 L. |
| IB-F09 | Low | `refuel` ignores `source` when `machineId` is absent. |
| IB-F10 | Low | `supplierOrderFill` has no production caller. |
| IB-F11 | Low | Diesel input quote omits the published delivery/pump adjustments. |
| IB-F12 | Low | `extendedSystems.inputMarket.stock` is read but never written. |

## 7. Resolved items confirmed

- **IB-01** — supply shocks enabled in standard (`systems.ts#catalogSystemOptions`).
- **IB-02** — `inventoryCarryChargeNight` wired into `createFinanceSystem`.
- **IB-03** — `chemical_dealer` and `fuel_terminal` publish bulk tiers.

## 8. What was not verified

- No fixed-seed dispatcher probe was executed. "Source-derived arithmetic" (fill percentages, delivered fuel prices, tier discounts) is not a runtime result.
- No 365-day run was executed for `--seed 1`; no claim is made that the persona is profitable today.
- `docs/reference/scripted-year-baseline.json` was only inspected as a committed, dated artifact.
- `bun test`, the full check chain, and any live model provider were not run.

## 9. Summary

- Prompt anchors checked: 46 (43 original + 3 finance-system)
- Missing anchors: 0
- Unexported anchors: 1 (module-private `inventoryCarryChargeNight`, wired)
- `lat.md` references unresolved: 0
- Runtime probes: 0
- No source, test, catalog, configuration, or `lat.md/` file modified.
