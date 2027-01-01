# Verification

Audit run header: seed=1 (`--seed 1`) | ruleset=realism_v1 (standard) |
opening=standard `buildStartingState` (F-001, 40 ac, $100,000 cash) |
horizon=365 days (Y0 D1..D365) | runtime=not re-probed.

Date: 2026-12-28. Pass type: source-first, no live model provider, no
`bun test`, no full check chain, no fixed-seed dispatcher probe (not
authorized). All results below are **source-verified** unless otherwise noted.

## Method

1. Read the required `lat.md/` documents (non-test, excluding `tests/**` and
   `.cache/**`): `crops.md`, `crop-operations.md`, `livestock-systems.md`,
   `livestock.md`, `weather.md`, `environmental-systems.md`, `scheduler.md`,
   `simulation.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`,
   `scoring.md`, `state-seams.md`, `invariants.md`, `tool-catalog.md`,
   `tool-plumbing.md`, `tools.md`, plus root `README.md` and `CHANGELOG.md`.
2. Resolved every named source symbol to its current owner file in `src/` and
   read the handler → engine mutation → scheduler/Night → observation →
   ledger/NAV → invariants path.
3. Searched for live callers of each named helper (not just declarations).
4. Read the catalog data (`crops/alfalfa.json`, `crops/cover_mix.json`,
   `products/seed.json`, `products/feed.json`, `equipment.json`,
   `grain-handling.json`) for the forage ids and bands.
5. Did not modify `src/`, `tests/`, catalogs, configuration, or `lat.md/`.

## Source anchors resolved

| Symbol | Owner file | Status |
|---|---|---|
| `forageToolEntries` | `src/farmbench/tools/registry-work-order-forage.ts` | resolved, single registration |
| `TOOL_REGISTRY` / `providerVisibleTools` / `availableToolsForState` / `exportToolSchemas` | `src/farmbench/tools/registry.ts` | resolved |
| `TOOL_ARG_KEYS_BY_NAME` / `fallbackArgKeysFor` | `src/farmbench/tools/input-schema-fallbacks.ts` (+ `.json`) | resolved |
| `invokeTool` / `invokeToolCore` / `validateToolArgs` / `normalizeToolArgKeys` | `src/farmbench/runner/dispatcher.ts`, `tool-validation.ts` | resolved |
| `FORAGE_CROPS`, `FORAGE_STORAGE`, `applyForageWorkOrderCompletion`, `advanceForageNight`, `setForageBudget`, `forageCoverDays`, `testForageLot`, `forageAlerts`, `forageBudgetClosure`, `baleForage`, `beginForageCut` | `src/farmbench/engine/forage.ts` (storage constants re-exported from `forage-constants.ts`) | resolved |
| `FORAGE_TEST_TURNAROUND_DAYS` | `src/farmbench/engine/forage-constants.ts` | resolved (value 3) |
| `applyFieldOperationCompletion` | `src/farmbench/engine/crop-operations.ts` | resolved, delegates `forage_field` |
| `runScheduler`, `requeueBlockedWorkOrder`, `reverseWorkOrderCosts` | `src/farmbench/engine/scheduler/index.ts` | resolved |
| `createLaborSystem`, `runNightDomainPasses` | `src/farmbench/engine/labor-system.ts` | resolved; single live Night caller for `advanceForageNight` |
| `dailyForageAllowanceKgPerHead`, `dailyWinterStoredForageRationKgPerHead`, `topUpWinterReserve`, `consumeStoredForage` | `src/farmbench/engine/livestock-nutrition.ts` | resolved |
| `marketsToolEntries` | `src/farmbench/tools/registry/markets.ts` | resolved (`sell_forage` order 51.9) |
| `sellSpotLot` | `src/farmbench/engine/markets.ts` | resolved |
| `consumeInventoryQuantity` | `src/farmbench/engine/storage-logistics.ts` | resolved |
| `lienSaleGuard` | `src/farmbench/engine/lender.ts` | resolved |
| `assertForageState` | `src/farmbench/engine/state/invariants-extra.ts` | resolved |
| `ExtendedSystemsState` | `src/farmbench/engine/state/types.ts` (+ `forage.ts` module augmentation) | resolved |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts` | resolved, runs `forage` check |
| `buildObservation`, `domainObservationAlerts` (`observe-views.ts`) | `src/farmbench/engine/observe.ts`, `observe-views.ts` | resolved; forage alerts merged |
| `scoreFarmRun`, `computeDetailedNav` | `src/farmbench/engine/scoring.ts` | resolved; hay counted once via inventory |
| `detailedNavSync` | `src/farmbench/engine/state/nav.ts` | resolved (delegates to `computeDetailedNav`) |
| `warehouseReceiptKey`, `recordWarehouseReceipt` | `src/farmbench/engine/lender.ts` | resolved; not used by forage |
| `VALUE_ADDED_PENDING_EXPIRY_DAYS` | `src/farmbench/engine/observe-alerts.ts` | resolved; not used by forage |

## Caller checks

| Helper | Live caller? | Where |
|---|---|---|
| `advanceForageNight` | yes (one) | `labor-system.ts#runNightDomainPasses` |
| `applyForageWorkOrderCompletion` | yes | `crop-operations.ts#applyFieldOperationCompletion` |
| `forageAlerts` | yes | `observe-views.ts#domainObservationAlerts` |
| `forageCoverDays` | yes | `manage_forage status`, `observe.ts`, herd projection |
| `setForageBudget` | yes | `manage_forage action=budget` |
| `testForageLot` | yes | `manage_forage action=test` |
| `sellSpotLot` (forage sync) | yes | `sell_forage` handler |
| `forageCutBlockReason` | yes | `manage_forage schedule mow_forage` and `beginForageCut` |
| `forageBaleBlockedNotice` / `isForageBaleBlockedResult` | yes | completion + scheduler requeue |

## Not verified in this pass

- **Runtime**: no dispatcher probe, no `--seed 1` 365-day execution, no live
  model provider. Runtime success, harness-fault counts, cash/NAV results and
  terminal state are unverified.
- **Tests**: `bun test` was not run (out of scope for this pass).
- **Economic viability**: source-derived arithmetic only; no seed-1 profit
  claim.

## Defect evidence

F-01 (`manage_forage action=status` day 360–365) is a deterministic source
defect: `dailyWeather` throws for `day > 365`
(`src/farmbench/engine/weather.ts:465-467`), the status handler passes
`state.clock.day + offset` (offset 0..6) unguarded
(`src/farmbench/tools/registry-work-order-forage.ts:284-287`), and the
dispatcher classifies handler exceptions as `HARNESS_ERROR`
(`src/farmbench/runner/dispatcher.ts:1596-1625`). Because it is deterministic
and reachable in a 365-day run, it is recorded as Critical even without a
probe.

F-02, F-03, F-04, F-05, F-06, F-07, F-08 and F-09 are source-verified and
reproducible from the cited symbols.

## Evidence-class legend

- `source-verified` — read in the current tree.
- `committed-artifact` — in a committed file; treated as a lead, not proof.
- `runtime-probed` — none in this pass.
- `historical` — prior notes only; not relied on for current status.

---

## Post-remediation verification (2026-12-31)

All commands were run in `/workspace/farmer-bench` with `timeout 180`.

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-forage-hay-enterprise-farmer.test.ts` | **19 pass, 0 fail** — F-01..F-09 regressions (year-boundary status, pasture mow acres, token enums, budget alias, cut window, cover-day bases, laboratory account, harvest advisory/wet-bale boundary, sell_forage product/crop) |
| `bun test tests/unit/engine/forage.test.ts tests/unit/engine/forage-weather-environmental.test.ts` | **23 pass, 0 fail** — existing forage/engine coverage unchanged |
| `bun test tests/unit/tools/forage-sale.test.ts` | **1 pass, 0 fail** — existing sale path unchanged |
| `bunx biome check src/farmbench/tools/registry-work-order-forage.ts src/farmbench/engine/forage.ts src/farmbench/engine/ledger.ts src/farmbench/tools/registry/markets.ts src/farmbench/runner/tool-validation.ts src/farmbench/runner/dispatcher.ts tests/unit/agent-readiness-v6-forage-hay-enterprise-farmer.test.ts` | **0 errors** (only pre-existing warnings) |
| `bunx lat check` | **266 pre-existing repository diagnostics**, none attributable to the edited `lat.md/crops.md` additions (`forageHarvestAdvisory`, `forageInventoryCoverDays` resolve to exported symbols) |

Runtime seed-1 dispatch and economic profitability remain **not re-probed**
(no operator authorization). The post-remediation changes affect only the
source paths listed in `findings-and-fixes.md#implementation-status`; the
original audit evidence above is preserved unchanged.
