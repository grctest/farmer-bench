# 65 — Verification (input bulk-buyer farmer)

## Method / constraints

Full prompt (84 lines) + §1 lat focus read (`machinery-labor` Fuel/Inputs,
`events-markets`, `finance`, `information-programs`, `scheduler`,
`tool-domains`, `tool-catalog`, `tool-plumbing`, `state-seams`,
`invariants`, `simulation`, `scoring`, `tools`) + `README.md`/`CHANGELOG.md`.
§1-named `agent-readiness.md`/`remediation-state.md`/
`code-quality-improvements.md` absent from current `lat.md/` listing
(source-verified). `lat locate` attempted on multiple queries: all
"No sections matching query" — direct reads used. **No bash**, no tests/
lint/typecheck/`lat check`/providers; runtime not re-probed; writes only
under `prompt_results/agent-readiness-v6/input-bulk-buyer-farmer/`.

## Shared trace

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
`availableToolsForState` → `normalizeToolArgKeys` →
`validateToolArgs` (`runner/tool-validation.ts:106`) → `invokeToolCore`
(`runner/dispatcher.ts:1051`, state committed `:1743`) → handlers
(`order_input`, `refuel`, `get_input_market`) → engine
(`input-market`, `fuel-pricing`, `machinery`, `supply-shocks`) → Night
(`createStandardSystems`/`catalogSystemOptions`, market-system morning
delivery, machinery-system fuel delivery/burn, finance-system carry/interest)
→ observation (`buildObservation`, `pendingInputs`) → ledger → scoring NAV
(`computeDetailedNav`) → invariants hub.

## Symbol checklist (source-verified, live callers)

`inputsToolEntries`, `marketsToolEntries`, `refuelToolEntry`
(`machinery-logistics.ts:755`, via `machinery.ts:2004`),
`FUEL_BULK_DISCOUNT_TIERS/fuelBulkDiscountRate/fuelDeliveryCostCents`
(`fuel-pricing.ts:15,26,42` — note prompt's owner split is accurate:
diesel quote lives in `machinery.ts#dieselQuoteCentsPerL:1329`),
`YARD_TANK_CAPACITY_L/FUEL_TANK_RESERVE_L/defaultFuelCapacityL/refuelTank/
machineFuelBurnL/machineWeightFuelUpliftPct` (`machinery.ts`),
`macroAdjustedUnitPriceCents/supplierOrderFill/INPUT_STOCK_CAPS/
bulkDiscountCents/placeInputOrder/deliverDueInputOrders` (`input-market.ts`),
`createSupplyShockSystem/supplyShockPriceMultiplier/rationedSupplyQuantity`
(`supply-shocks.ts`), `adviceObservation` (`info-network.ts:337`, caller
`market-advice.ts:370` — advisory only, never settlement),
`inputOrdersInTransitCents` (`input-market.ts:1121`),
`upcomingObligationItems` (`obligations-night.ts:61`),
`accrueInterest` (`finance.ts:367`), `creditDecision/creditRatePct`
(`credit.ts:259,231`), `capacityResourcesForState` (scheduler capacity,
lat-cited), `buildObservation/postLedgerEntry/computeDetailedNav/
assertStateInvariants/assertAdvancedSystemsState` — all exist with callers
traced in stage docs. `buy_fuel`: **does not exist** (grep, source-verified);
yard restock is `refuel` without `machineId` as prompt states.
New symbols confirmed: `INVENTORY_CARRY_RATE_PER_DAY/
INVENTORY_CARRY_MAX_CENTS_PER_NIGHT` (`finance-system.ts:65-66`).

## Resolved-guard re-checks

- **IB-01 resolved — confirmed:** `shocksEnabled=true` unconditionally in
  `catalogSystemOptions` (`systems.ts:89-104`); dispatcher+facade pass it.
- **IB-02 resolved — confirmed:** `inventoryCarryChargeNight` wired in
  `createFinanceSystem` Night chain (`finance-system.ts:202`), bounded
  100,000c/night, shock-gated (residual breadth/visibility = 65-L3).
- **IB-03 / IB-04 / IB-05 still open — confirmed** at manifest.json:84/104,
  all macro call sites, and `obligations-night.ts:51` respectively;
  reported as 65-M1/M2/M5 without re-darkening IB-01/IB-02.

## Limits

Minified fallback-schema JSON not grep-verifiable (shared with 64-L1);
catalog values read directly from `manifest.json`. No runtime probe:
quote-vs-order parity claims are source-derived arithmetic (90% fill,
tier gates, 120c floor), labelled as such. Future probe seed would be 1,
single realism_v1 ruleset, 365 days — recorded, not executed.
