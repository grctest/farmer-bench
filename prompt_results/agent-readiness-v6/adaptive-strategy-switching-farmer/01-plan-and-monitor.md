# 01 — Plan and monitor

## Evidence header

- Seed `--seed 1` (planned), ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.
- Evidence class: `source-verified` (no runtime probe).

## Scope

`record_farm_plan`, `get_farm_plan_variance`, `get_profit_levers`, `get_climate`,
`get_weather_forecast`, `manage_markets`, `get_events`, `get_observation`. Verify actual actions,
dated information, deadlines and enabling tools.

## End-to-end trace

| Tool / action | Schema and registration | Availability predicate | Handler → engine mutation | Tick / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV |
|---|---|---|---|---|---|---|---|
| `record_farm_plan` (M/A/E) | `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries` order 97.1; args `plannedRevenueCents`, `plannedExpenseCents`, `capitalIntentCents`, `acreageByEnterprise`, `amend`, `note`; no `available`/`prerequisite` | always (phase M/A/E) | `src/farmbench/engine/farm-plan.ts#recordFarmPlan` validates safe-int non-negative cents; second non-amend filing returns `PRECONDITION_FAILED`; appends `FARMPLAN-<year>-<n>` with `supersedes` and `revision` | none (state mutation at tool boundary) | `extendedSystems.farmPlan.plans`; `src/farmbench/engine/state/invariants-extra.ts#assertFarmPlanState` registered in `invariants.ts` hub (domain `farm plan`) | `farmPlanAlerts` / `farmPlan` field on `buildObservation`; `get_farm_plan_status` | none (planning record only) |
| `get_farm_plan_variance` (any) | same entries, order 97.2, readOnly; `planId` optional | always | reads `recordFarmPlan`-persisted plan plus `farmPlanVariance` | none | no mutation | returns `{plan, budget, variance}` | none |
| `get_profit_levers` (any) | `src/farmbench/tools/registry/profit-levers.ts` order ?; `focus` string | always | `visibleValidatedProfitOpportunities` → `visibleProfitOpportunities` → `opportunityAvailable`/`opportunityRelevance` | none | no mutation; `validateRegisteredToolReference` guards phantom tools | returns levers (incl. `bootstrap_herd`, `bootstrap_crew`, `bootstrap_land`, `bootstrap_machine`) | none |
| `get_climate` (any) | `src/farmbench/tools/registry/advanced-systems.ts` order 3008; no args, readOnly | always | reads `state.climate.regime` and catalog definition | climate tick system mutates regime | `state.climate` checked by `assertAdvancedSystemsState` | returns regime/history/lastUpdate | none |
| `get_weather_forecast` (any) | `src/farmbench/tools/registry/observe.ts` order 557; `days` integer 1..7 | always | `forecastWeatherWithConfidence` seeded; clamps to `365 - day`; `weather_premium` subscription upgrades bands; free bands coarsened and report `enablingTool: 'subscribe'` | weather/climate tick | no mutation | `issuedDay`, `requestedDays`, `availableDays`, `forecasts` with `confidence` | none |
| `manage_markets` (M/A/E) | `src/farmbench/tools/registry/market-rhythm.ts` order 51; actions `enable`, `calendar`, `bid`, `weight` | always | enable stamps `extendedSystems.marketRhythm`; others read seeded bid/live weight | none for read; market system for prices | invariant via `assertAdvancedSystemsState` | noisy daily cash bid; `get_observation` `market` slice | none |
| `get_events` (any) | `src/farmbench/tools/registry/events.ts` order 49; `action` `list`/`summary`/`chains` | always | reads `state.events`; `summarizeEventBreadth` stages `onset`/`active` vs past | `events` tick system records events | `state.events` bounded and checked | `events`, `count`, `active` | none |
| `get_observation` (any) | `src/farmbench/tools/registry/observe.ts` order 0; optional `includeProvenanceGapReport` | always | `src/farmbench/engine/observe.ts#buildObservation`; `selectObservedOpportunities` reserves a persona-critical sell-side slot (`PERSONA_CRITICAL_OPPORTUNITY_SLOTS = 1`, `MAX_OBSERVED_OPPORTUNITIES = 8`) | reads settled state | no mutation; observation cache keyed by state identity | `alerts` (with `enablingTool`, `deadlineDay`, `expiresAtTick`), `capacity`, `domains`, `capabilities`, `farmPlan` | reads NAV only |

## Stage gates

- **Exposed** — pass: each of the eight tools has one registry entry, no placeholder, phase `'*'`
  for reads and `M/A/E` for mutations.
- **Reachable** — pass: no `available`/`prerequisite` gate blocks the adaptive farmer; `manage_markets`
  and planning tools are present from day 0.
- **Executed** — pass: dispatcher routes through validated schemas and `invokeTool`; read tools are
  `readOnly`.
- **Effective** — pass: plan variance consumes persisted ledger via `buildFinancialReport`,
  observation consumes persisted state.
- **Observable and recoverable** — pass: `get_observation` alerts carry `enablingTool` and
  deadline fields; `get_weather_forecast` on day 365 returns `INVALID_FORECAST_WINDOW` with a
  reason instead of an empty OK page.
- **Settled and durable** — pass: farm plan state is guarded by `assertFarmPlanState` in the
  invariant hub; `get_farm_plan_variance` reads `buildFinancialReport`.
- **Repeatable and economical** — source-verified loop is repeatable (amend re-baselines);
  economic outcome not verified.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: stage supported in source; economic result unverified
