# Stage 1 — Plan and monitor

**Header:** seed `1` (declared, not executed) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only audit, runtime not re-probed.

**Stage verdict: Partially functional.** Every named planning/monitoring tool is
registered, reachable from the standard opening and wired to a real handler. The
plan record is validated and persists correctly, but two read/write seams silently
substitute or invent values (AS-09, AS-10) and the discovery surface omits the two
pivots this persona exists for (AS-08).

## Evidence matrix

| Gate | Public tool / action | Schema & registration | Handler (source symbol) | Engine mutation / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Evidence class | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `record_farm_plan` | `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries`, order 97.1, finance domain, phase `M/A/E` | `src/farmbench/engine/farm-plan.ts#recordFarmPlan` | Writes `extendedSystems.farmPlan.plans` | `assertFarmPlanState` (`invariants-extra.ts`): unique ids, one current plan per year, monotonic `revision`, `supersedes` must point back to the same year | `farmPlanAlerts` feeds `get_farm_plan_status` (not the prompt) | None (plan is not a ledger record) | source-verified | Exposed |
| Reachable | `record_farm_plan` | Generated schema from `TOOL_ARG_KEYS_BY_NAME`; `plannedRevenueCents`/`plannedExpenseCents`/`capitalIntentCents` are optional at the boundary | `recordFarmPlan` | No domain prerequisite; phase `M/A/E`; no cash gate | Opening state has no `farmPlan`; first filing always passes | Never reveals hidden yields/prices | None | source-verified | Reachable |
| Executed | `record_farm_plan` | `numberArg(input, 'plannedRevenueCents', 0)` etc. | `recordFarmPlan` validates safe integers ≥ 0, `amend` requires a prior current-year plan | Direct synchronous mutation | Plan id `FARMPLAN-<year>-<n>`; cap `MAX_FARM_PLANS` = 12 | Budget returned (`plannedMarginCents`, `totalCashNeedCents`) | None | source-verified | Executed |
| Effective | `record_farm_plan` | — | `recordFarmPlan` | A second non-amend filing is refused `PRECONDITION_FAILED`; amendments carry `revision` + `supersedes` | `latestFarmPlan` resolves superseded revisions | `farmplan:amended` low-severity note | None | source-verified | **Partial** (AS-10: missing amounts default to zero and file a real plan) |
| Exposed / Reachable | `get_farm_plan_variance`, `get_farm_plan_status` | `farmPlanToolEntries` orders 97.2/97.3, phase `*`, `readOnly: true` | `farmPlanVariance`, `latestFarmPlan`, `farmPlanBudget` | None | Reads the same plan records | Variance vs `buildFinancialReport`, `upcomingObligationItems`, `buildBalanceSheetReport` | Reads equity from the balance sheet | source-verified | **Partial** (AS-09: unknown `planId` falls back to the latest plan) |
| Exposed / Reachable | `get_profit_levers` | `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`, finance, phase `*`, read-only | `visibleValidatedProfitOpportunities` → `visibleProfitOpportunities` → `opportunityAvailable` / `opportunityRelevance` | None | None | Returns each lever's `tool`, `label`, `requires`; observation takes the top eight | None | source-verified | **Partial** (AS-08: no first-apiary or lease bootstrap lever) |
| Exposed / Reachable | `get_climate` | `advancedSystemsToolEntries` (`src/farmbench/tools/registry/advanced-systems.ts`), climate domain, phase `*`, read-only | Reads `state.climate?.regime`, bounded history and catalog definition | None | Persisted by the climate system (`advanceClimateState`) | Reports the active regime and catalog bands | None | source-verified | Functional |
| Exposed / Reachable | `get_weather_forecast` | `observeToolEntries`, observe domain, order 5, phase `*` | `forecastWeatherWithConfidence` with seed from dispatcher context | None | None | 1–7 day point forecast; `weather_premium` subscription unlocks the detailed central-80% band; `availableDays = min(days, 365 - day)` so no forecast crosses the year boundary | None | source-verified | Functional (within the year) |
| Exposed / Reachable | `manage_markets` | `marketRhythmToolEntries` (`src/farmbench/tools/registry/market-rhythm.ts`), markets domain, phase `M/A/E` | `enableMarketRhythm`, `marketRhythmStatus`, cash-bid and weight-class reads | `createSession` stamps `extendedSystems.marketRhythm` when absent; `enable` persists it | `appliedReports` keyed `id@yearIndex`; bounded notices | Report calendar and up-to-7-day warning only when opted in | None | source-verified | Functional |
| Exposed / Reachable | `get_events` | `eventsToolEntries` (`src/farmbench/tools/registry/events.ts`), events domain, phase `*` | Reads `state.events`; `action=summary` / `chains` | Event lifecycle advanced by the events tick | Event windows persisted as `startTick`/`expiresAtTick` | Reveals only staged events | None | source-verified | Functional |
| Exposed / Reachable | `get_observation` | `observeToolEntries`, order 0, phase `*`, read-only | `buildObservation` through `cachedObservation` | None | None | Publishes `domains: activeDomains(state)`, `capabilities: domainCapabilityMap(state)`, bounded opportunities (8), alerts, deadlines, notices | NAV in the envelope only | source-verified | Functional |

## Trace

1. **Exposure.** All nine tools resolve to exactly one registry entry; the
   `TOOL_BY_NAME` index throws on a duplicate at module load
   (`src/farmbench/tools/registry.ts`). `get_observation` is at order 0 and
   `get_weather_forecast` at order 5 in `observeToolEntries`; `record_farm_plan`
   is 97.1 in `farmPlanToolEntries`. No placeholder flags were found on them.
2. **Reachability.** None of the nine carries a `prerequisite` domain or a state
   `available` predicate. From the standard opening (no farm plan, no market
   rhythm) every one is callable in the appropriate phase. `record_farm_plan`
   is the only mutation and it is `M/A/E`, which matches the interactive phase
   clock (`PHASE_WINDOWS`: night has zero rounds).
3. **Execution.** `recordFarmPlan` is a synchronous handler-side mutation: it
   validates the money fields as safe integers ≥ 0, refuses a duplicate
   first filing, caps the plan list, and writes
   `extendedSystems.farmPlan = { plans: [...plans, plan] }`. The dispatcher
   commits the replacement state after validation; there is no scheduler or
   Night caller for plans.
4. **Effectiveness.** The plan is a caller-supplied intent record. It never
   infers yields or prices, and `farmPlanVariance` compares it with the same
   ledger and obligation reports used elsewhere. Two defects break the
   effectiveness gate: an unknown `planId` silently returns the latest plan
   (AS-09), and omitted money arguments file a zero plan rather than failing
   (AS-10).
5. **Observation and recovery.** `get_farm_plan_status` reports the plan list,
   the current plan and the alert count; `get_observation` publishes the current
   `farmPlan` only when one exists (`observe.ts`). A rejected filing returns a
   code (`VALIDATION_ERROR`, `PRECONDITION_FAILED`, `RECORD_CAP_EXCEEDED`) and
   leaves state unchanged, so retry is safe.
6. **Settlement and durability.** A plan is not an asset or liability; NAV is
   untouched. The plan list is part of canonical state and is validated on
   every persisted read through the hub, so it survives ticks and snapshots.
7. **Repeatability and economics.** Filing, amending and reading is repeatable
   within a year and across years; the cap of 12 records bounds a long run.
   Nothing here is a profitability mechanism, so the economic result is
   neutral by construction.

## Stage findings

- **AS-09 (Medium)** `get_farm_plan_variance` substitutes the latest plan for an
  unknown id.
- **AS-10 (Medium)** `record_farm_plan` defaults missing economic inputs to zero.
- **AS-08 (Medium)** `get_profit_levers` cannot advertise the first apiary or a
  lease, because `bees` requires an existing apiary and no lever names
  `create_lease`.
