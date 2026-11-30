# Verification — input bulk-buyer farmer

Current-source re-audit 2026-11-29 produced without executing the benchmark. Citations were re-checked against the current tree.

## Design / implementation-map documents read

`lat.md/machinery-labor.md`, `events-markets.md`, `finance.md`, `information-programs.md`, `scheduler.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, root `README.md`, `CHANGELOG.md`. Test docs, `plans/` and `deferred/` excluded; no live model provider used.

## Source symbols re-verified

`tools/registry/inputs.ts#inputsToolEntries`, `tools/registry/markets.ts#marketsToolEntries`, `tools/registry/machinery-logistics.ts#refuelToolEntry`, `registry.ts#TOOL_REGISTRY#exportToolSchemas`, `input-schema-fallbacks.ts#fallbackArgKeysFor`, `registry-types.ts#normalizeToolArgKeys`, `runner/tool-validation.ts#validateToolArgs`, `runner/dispatcher.ts#invokeTool`, `engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS#fuelBulkDiscountRate#fuelDeliveryCostCents`, `engine/machinery.ts#dieselQuoteCentsPerL#YARD_TANK_CAPACITY_L#FUEL_TANK_RESERVE_L#refuelTank#machineFuelBurnL#machineWeightFuelUpliftPct`, `engine/input-market.ts#macroAdjustedUnitPriceCents#supplierOrderFill#INPUT_STOCK_CAPS#bulkDiscountCents#placeInputOrder#deliverDueInputOrders#inputOrdersInTransitCents#MACRO_COUPLING_BETAS`, `engine/supply-shocks.ts#createSupplyShockSystem#supplyShockPriceMultiplier#rationedSupplyQuantity`, `engine/info-network.ts#adviceObservation`, `systems.ts#catalogSystemOptions#createStandardSystems`, `catalog/data/products/manifest.json#supplier_policies`, `finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS#upcomingObligationItems`, `finance.ts#accrueInterest`, `credit.ts#creditDecision#creditRatePct`, `scheduler/capacity.ts#capacityResourcesForState`, `finance-system.ts#createFinanceSystem`, `scoring.ts#computeDetailedNav#FORCED_LIQUIDATION_HAIRCUTS`, `observe.ts#buildObservation`, `ledger.ts#postLedgerEntry`, `state/invariants.ts#assertStateInvariants`, `state/invariants-advanced-systems.ts#assertAdvancedSystemsState`.

## Evidence classes used

**source-verified** for all wiring/symbol claims; **committed-artifact** for the scripted-year baseline; **historical** for prior v6 leads. No claim is **runtime-probed**.

## Re-verification results

- **IB-01 open:** `catalogSystemOptions` early-returns for non-`realism_v1`; no shock system in standard.
- **IB-02 open:** no inventory carrying cost in any Night finance pass.
- **IB-03 open:** `chemical_dealer` and `fuel_terminal` have empty `bulk_discounts` in the manifest.
- **IB-04 open:** both macro quote callers pass only the commodity move; `energyMovePct` defaults to 0.
- **IB-05 open:** `input_delivery` absent from `PAYABLE_SCHEDULED_KINDS`.
- **IB-06 open:** no purchase-timing lens in `V6_PERSONA_LENS_IDS`.

## Unresolved checks

- No fixed-seed 365-day persona run; economic viability unmeasured.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: catalog manifest supplier_policies (bulk_discounts empty), engine/input-market.ts#macroAdjustedUnitPriceCents (101-117) callers (709, 1179), engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS (51-56). New/relevant symbols: `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY`, `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_MAX_CENTS_PER_NIGHT`.
Changed files: `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/systems.ts`, `src/farmbench/engine/finance/obligations-night.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
