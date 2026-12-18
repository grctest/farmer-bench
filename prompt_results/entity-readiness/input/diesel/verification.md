# Verification — diesel (current source re-audit)

## What was read (source-first)

1. Prompt `prompts/plan-prompt/input-12-diesel.md` in full.
2. Design docs first: all design intent sections of `lat.md/*.md` relevant to this
   entity, especially `lat.md/machinery-labor.md#Fuel and logistics`,
   `lat.md/catalog-domains.md#Products, markets, and finance`,
   `lat.md/events-markets.md#Supply shocks and competitors`,
   `lat.md/finance.md#Ledger`, plus `lat.md/tool-catalog.md`,
   `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/scheduler.md`,
   `lat.md/web-client.md`, `lat.md/land-water.md`, `lat.md/compliance-trade.md`,
   and root `README.md` / `CHANGELOG.md`. Test-spec pages under `lat.md/tests/**`
   were consulted only as committed-artifact leads, never to establish current
   status. `plans/` and `deferred/` were not read.
3. Prior report in `prompt_results/entity-readiness/input/diesel/` was read as a
   historical lead only and overwritten.
4. Current source, re-derived from `TOOL_REGISTRY` outward:
   - `tools/registry.ts#TOOL_REGISTRY:844`, `#availableToolsForState:1054`;
     `tools/registry/machinery.ts:2038` and `tools/registry/machinery-logistics.ts#refuelToolEntry:796`.
   - `tools/registry/machinery-logistics.ts#refuelHandler:805-1163`,
     `#orderYardFuel:1323-1398`, `#scheduleFuelDelivery:1241-1320`.
   - `catalog/data/products/fuel.json`, `catalog/products.ts#ProductCatalogSchema:73`,
     `engine/systems.ts:88-104`.
   - `engine/fuel-pricing.ts` (full), `engine/machinery.ts#refuelTank`,
     `#fuelBurnAgainstReserve`, `#machineFuelBurnL`, `#dieselQuoteCentsPerL`,
     `#deliveredFuelPriceCentsPerL`, `#fuelConsumptionPosting`,
     `#lowFuelReserveObservation`, cold authorities at `:167`, `:1585`.
   - `engine/machinery-system.ts#createMachinerySystem:258`,
     `#deliverDueFuel:1125`, burn/reserve pass `:413-527`.
   - `engine/scheduler/index.ts#postWorkOrderCosts:2127`, caller `:2570`.
   - `tools/registry/inputs.ts:940-1040` (TMR burn),
     `tools/registry/market-input-quote.ts:134-157` (advisory rationing).
   - `engine/supply-shocks.ts#supplyShockExpired`, `#activeSupplyShocks`,
     `#expireSupplyShocks`, `#supplyShockRationingPct`,
     `#revalidateSupplyShockExposure`, `#createSupplyShockSystem`;
     `engine/systems.ts:101-104`.
   - `engine/observe.ts#buildObservation.fuel:266-302`,
     `tools/registry/observe.ts#get_observation:316`.
   - `engine/ledger.ts#CHART_OF_ACCOUNTS:68-97`,
     `engine/state/invariants-foundation.ts:326-332`,
     `engine/scoring.ts#collectRawSums:766-779` / `#computeNav:1032`,
     `engine/scenario.ts#OPENING_DIESEL_LOT:70-80`.
   - Committed tests read as dated evidence only: `tests/fuel-pricing.test.ts`,
     `lat.md/tests/unit-engine.md`, `lat.md/tests/unit-root.md`.

## Configuration recorded for evidence

| Item | Value |
|---|---|
| Seed | `1` (declared fixed lens; no run executed) |
| Ruleset | `realism_v1` (`run-config.ts#resolveRunConfig:233`) |
| Opening | canonical opening, `standard` difficulty; 1,000 L summer clean diesel `L-001`, 10,000,000c cash |
| Horizon | 365-day crop year, 4 phases/day |
| Dispatcher probe | **Not performed** — no explicit operator authorization. Runtime behavior was not re-probed; no claims labelled `runtime-probed`. |

## Evidence classes used

- **source-verified** — all current claims in the stage documents and findings table.
- **committed-artifact** — checked-in tests / `lat.md/tests/**` specs, read but not re-run.
- **historical** — prior report in this folder; used only for finding-ID continuity and the "Resolved since prior audit" checks.
- **runtime-probed** — none.

## What was deliberately not done

- No `bun test`, `npm test`, check chain, CI check or test harness of any kind (operator forbidden).
- No live model provider / LLM API and no fixed-seed dispatcher probe.
- No source, test, catalog, config or `lat.md/` modification; only report markdown written, and only to `prompt_results/entity-readiness/input/diesel/`.

## Result

- **Overall: Partially functional.**
- Technical support: **Partially functional** — identity, volume-bound pricing with a
  120c/L floor, one-time delivery under a unique lot, reserve-bounded state-derived
  burn, cold-weather authorities, shock expiry, observation and ledger/NAV settlement
  are source-live; open: D-02 (High), D-03/D-04/D-07/D-08 (Medium),
  D-06/D-09/D-10 (Low).
- Economic result: **Not established** — attribution gap D-06 and no runtime probe;
  source-only arithmetic proves no free litres or sub-floor delivered price on the
  delivery path, but cannot prove a dispatcher path succeeds or that the tier is
  economical.
- Resolved since prior audit: D-01 litre destruction on a full-tank winter swap
  (replaced by D-07 grade-overwrite caveat), plus catalog price authority,
  volume-only tiers, one-time posting and active-only shock expiry.
