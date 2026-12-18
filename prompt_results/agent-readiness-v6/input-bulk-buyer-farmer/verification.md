# Verification record — input bulk-buyer re-audit

## Method and constraints honored

- **Source-first:** current findings were derived by reading current `src/farmbench` and `lat.md` files before consulting any prior audit. Historical leads were read only afterward (`core_plans/_work/findings_index.jsonl:1543-1551`) and used only to preserve finding IDs / probe ideas.
- **No tests or test commands** were run (`bun test`, `npm test`, check chains, CI) — operator prohibition.
- **No subagents or nested helpers** were spawned — operator hard cap.
- **No live model provider / LLM API** invoked — operator prohibition.
- **No source, tests, catalogs, config or `lat.md/` files modified** — only the 10 markdown files in this report folder were written.
- **No fixed-seed dispatcher probe** — not authorized. Runtime behavior was **not re-probed**; all conclusions are static file/symbol evidence.
- **Evidence labels:** every material claim in the stage docs is tagged **source-verified**, **committed-artifact** (catalog JSON / historical index), **runtime-probed** (none), or **historical** (prior leads). Source-derived arithmetic is used only to establish impossibilities/defects, never runtime success.
- **Frame recorded (not executed):** seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day / 4-phase / 1,460-tick horizon (`core/calendar.ts:6,10,14`). No seed-1 or reference profitability is claimed.

## Explicit symbol checklist from prompt §4 (all checked against current source)

| # | Required check | Current source result | Class |
|---|---|---|---|
| 1 | `tools/registry/inputs.ts#inputsToolEntries` single, correct phase/domain, no invented `buy_fuel` | `inputs.ts:154` (`order_input` at 155-164, `M/A/E`, domain `inputs`); spread at `registry.ts:197`; grep `buy_fuel` in `src/` = 0 | source-verified |
| 2 | `tools/registry/markets.ts#marketsToolEntries` `get_input_market` | `markets.ts:2020-2082`, domain `markets`, phase `'*'`, read-only behavior; one entry | source-verified |
| 3 | `tools/registry/machinery-logistics.ts#refuelToolEntry`; yard restock is `refuel` without `machineId` | `machinery-logistics.ts:796-1165`; no-machine branch `:857-864`; included via `machinery.ts:2038`; no `buy_fuel` | source-verified |
| 4 | `tools/registry.ts#TOOL_REGISTRY` / `exportToolSchemas` / `providerVisibleTools` / `availableToolsForState` | `registry.ts:844-905` (sort + schema canonicalization), uniqueness `:908-917`, `providerVisibleTools:968-969`, `availableToolsForState:1054-1088`, `exportToolSchemas:1157-1171` | source-verified |
| 5 | `input-schema-fallbacks.ts#fallbackArgKeysFor`, `registry-types.ts#normalizeToolArgKeys`, `tool-validation.ts#validateToolArgs`, `dispatcher.ts#invokeTool` | `input-schema-fallbacks.ts:1401-1420`; `registry-types.ts:354-380`; `tool-validation.ts:252-327`; `dispatcher.ts:944-966,997-1071` (idempotency key `:922`, call-id conflict `:1012-1038`, `assertSourceDerivedArgs:1061`) | source-verified |
| 6 | Fuel pricing: `FUEL_BULK_DISCOUNT_TIERS`, `fuelBulkDiscountRate`, `fuelDeliveryCostCents` | `fuel-pricing.ts:16-19,27-35,42-55` — tiers 1,000 L/5%, 500 L/2%, no stacking; **floor `Math.max(120, quote)` at :52 → F-04** | source-verified |
| 7 | Machinery: `dieselQuoteCentsPerL`, `YARD_TANK_CAPACITY_L`, `FUEL_TANK_RESERVE_L`, `defaultFuelCapacityL`, `refuelTank`, `machineFuelBurnL`, `machineWeightFuelUpliftPct` | `machinery.ts:1424-1455,1394,1400,1534,613,1552,1320-1336`; liters validated as safe integers in refuel (`machinery-logistics.ts:808-811`) and `fuelDeliveryCostCents` (`:46-48`) | source-verified |
| 8 | Actual burn and quote parity | `fuelConsumptionPosting` (`machinery.ts:1345-1375`) uses `deliveredFuelPriceCentsPerL` (`:1378-1389`); work-order fuel uses `dieselQuoteCentsPerL` (`lat.md/machinery-labor.md:65`) | source-verified |
| 9 | Input economics: `macroAdjustedUnitPriceCents`, `supplierOrderFill`, `INPUT_STOCK_CAPS`, `bulkDiscountCents`, `placeInputOrder`, `deliverDueInputOrders` | `input-market.ts:118-141,144-172,274-285,259-267,596-1024,1050-1135`; caller `supplierStockUnits` ignored (`:682-683`); **energy leg default 0 → F-03; diesel delivery ungraded → F-01; no yard cap → F-06; `supplierOrderFill` has no live caller → D-01 (live fill inlined at `:691-751`)** | source-verified |
| 10 | Honest fills / prepaid / one-time delivery | `placeInputOrder` posts prepaid once (`:921-933`); `deliverDueInputOrders` throws on duplicate lot id (`:1073-1077`) and removes the scheduled item (`:1116`); lead-time and forward ETA validated (`:655-660,883-906`) | source-verified |
| 11 | Shocks: `createSupplyShockSystem`, `supplyShockPriceMultiplier`, `rationedSupplyQuantity`, `adviceObservation`, `createStandardSystems` | `supply-shocks.ts:352,113-124,202-235`; `info-network.ts:429-468`; `systems.ts:152-220`; shocks enabled via `catalogSystemOptions:91,101-108` (IB-01 resolved) | source-verified |
| 12 | Shocks affect live quotes, not only observations | `market-input-quote.ts:83-95,134-154` and `input-market.ts:728-759` both apply shock multiplier/rationing; `machinery.ts#dieselQuoteCentsPerL:1432-1441` | source-verified |
| 13 | Cash/capacity: `inputOrdersInTransitCents`, `upcomingObligationItems`, `accrueInterest`, `creditDecision`, `creditRatePct`, `capacityResourcesForState` | `input-market.ts:1142-1146`; `obligations-night.ts:66-` (**`PAYABLE_SCHEDULED_KINDS:52-57` omits `input_delivery` → F-07**); `finance.ts:389-432`; `credit.ts:385-,357-375`; `scheduler/capacity.ts:343-` | source-verified |
| 14 | Inventory-specific carrying cost exists (not narrative) | `finance-system.ts:59-60,62-108,188,192` — bounded `storage`/`cash` debit under active shocks (IB-02 resolved) | source-verified |
| 15 | Observation/settlement: `buildObservation`, `postLedgerEntry`, `computeDetailedNav`, `assertStateInvariants`, `assertAdvancedSystemsState` | `observe.ts:4013-` (**`pendingInputs` stale kind at :342 → OBS-01**); `ledger.ts:150,270,418`; `scoring.ts:1922,765-814`; `invariants.ts:127-236,1357-1401`; `invariants-advanced-systems.ts:309-325` | source-verified |
| 16 | Stock/tank caps, unique delivery IDs, cash/ledger agreement, NAV, repeat cycles | Caps: `INPUT_STOCK_CAPS:274-285`, `YARD_TANK_CAPACITY_L:1394` (no invariant enforcing yard cap → F-06); unique ids `invariants.ts:1374-1401`; cash/ledger `ledger.ts#postLedgerEntry:150,accountBalanceCents:418`; NAV `scoring.ts:765-814,1922` | source-verified |

## Resolved-since-prior-audit confirmation (checked, not re-reported)

| Item | Current evidence | Status |
|---|---|---|
| IB-01 supply shocks off in standard | `systems.ts#catalogSystemOptions:91` `shocksEnabled = true`; `:101-108` registers `createSupplyShockSystem`; `createStandardSystems:198-200`, `standardSystemNames:145` | resolved (source-verified) |
| IB-02 no inventory carrying cost | `finance-system.ts:59-60,62-108,188,192` | resolved (source-verified) |
| IB-03 no bulk tiers for chemical/fuel suppliers | `catalog/data/products/manifest.json:84-97,117-126` | resolved (committed-artifact) |
| F-02 full-tank winter swap | `machinery-logistics.ts:903-916` `TANK_FULL` guard | resolved (residual tracked as F-02b) |
| S9 historical schema-parity lead | `input-schema-fallbacks.json#tools.order_input` lists `item`, `qty`, `supplier`, `variety`, `deliveryDay`, seed-lot keys; `TOOL_ARG_KEYS_BY_NAME = {...raw.tools}` (`input-schema-fallbacks.ts:297-300`) → `fallbackArgKeysFor:1401-1420`. `refuel` keys include `litres`, `source`, `grade`, `machineId`. | no longer reproduces (source-verified) |

## Still-open confirmation at current owners

| Item | Current owner symbol | Confirmed |
|---|---|---|
| F-01 (High) | `input-market.ts#deliverDueInputOrders:1050-1135` (no grade) + `machinery-logistics.ts#persistedFuelGrade:1410-1421` / yard branch `:1029-1044` (fail closed) | yes — source-verified |
| IB-04/F-03 (Medium) | `input-market.ts#macroAdjustedUnitPriceCents:118-141` (default `energyMovePct=0`) + `#macroCouplingReadout:68-82` + callers (`market-input-quote.ts:91-95`, `input-market.ts:771-775`, `machinery.ts:1450-1454`) | yes — source-verified |
| IB-05/F-07 (Medium) | `obligations-night.ts#PAYABLE_SCHEDULED_KINDS:52-57` + `#upcomingObligationItems:126-138` | yes — source-verified |

## What this audit cannot prove

- No **runtime-probed** claim exists: a dispatcher path succeeding, a specific seed reaching terminal state, seasonal NAV, or persona profitability were not exercised.
- Committed artifacts (catalog JSON, the historical findings index) are dated evidence only; they do not prove today's dispatcher behavior. The current source was re-derived independently.
- Source arithmetic establishes concrete defects/impossibilities (e.g., `Math.max(120, quote)` discards dips; ungraded lots are refused by the only grade reader) but not economic success.

## Deliverable index

`README.md`, `01-orientation.md`, `02-macro-pricing.md`, `03-bulk-fuel.md`, `04-bulk-inputs.md`, `05-shocks.md`, `06-cash-interplay.md`, `07-profit.md`, `findings-and-fixes.md`, `verification.md` — all under `prompt_results/agent-readiness-v6/input-bulk-buyer-farmer/`. Overwritten/created only there.
