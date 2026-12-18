# Stage 1 - Orientation

Read the farm's risk position before acting: insurance status, the payable wall, cash
projection, climate, forecast, work windows, events and profit levers.

Header: seed `--seed 1` (probe convention), ruleset `realism_v1`, opening `standard`,
horizon 365 days / 1,460 ticks. Probe status: **not re-probed** (source-only audit).

## Trace

Every row was followed from `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`) through
`providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`
and `normalizeToolArgKeys` into `invokeTool`.

| Public tool/action | Registration and availability | Handler and engine mutation | Night/scheduler caller | Persisted state and invariant | Observation/alert | Ledger/NAV |
|---|---|---|---|---|---|---|
| `get_insurance_status` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` order 29, domain `observe`, action `get_insurance`, phase `*`. No `available` predicate, no placeholder. | `invoke` reads `state.insurance.policies`, decodes `noncrop_policy:` applications, adds `holdActive`/`holdCleared` from `adjusterHoldUntilDay`. No mutation. | None. | `assertInsuranceState` (`src/farmbench/engine/state/invariants-insurance.ts`) guards the policy fields on every validated tick. | Returns adjuster service descriptor (`INSURANCE_ADJUSTER_SERVICE`), `RMA_INSURANCE_DEADLINES`, policy holds, decoded non-crop policies, claim counts. | No posting. |
| `get_upcoming_obligations` | `src/farmbench/tools/registry/finance.ts#financeToolEntries` order 26.5, action `get_obligations`, phase `*`, `readOnly: true`, closed `inputSchema` (`horizonDays`, `horizon_days`, `dry_run`). | `upcomingObligationItems` + `upcomingNamedDeadlines` + `deadlineObservation` + `coopDefaultExposure`. No mutation. | None. | Reads persisted scheduled items, obligations, term loans, policies, leases, property-tax accrual, failure record. | Same items feed `Observation.cashFlow` (14-day wall, runway) in `src/farmbench/engine/observe-views.ts`. | No posting. |
| `project_cash_flow` | `finance.ts#financeToolEntries` order 26.6, phase `*`, `readOnly: true`, same horizon schema. | `upcomingObligationItems` then `buildCashFlowReport`; `projectedBalanceCents = cash - payables`, `shortfallCents`, `critical`. | None. | Same payable seam as above. | `basis: payables_only`, `receivablesModeled: false`. | No posting. |
| `get_climate` | `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` (`climateTool`) order 114, domain `climate`, action `get_regime`, phase `*`, `readOnly: true`. | Reads persisted `state.climate.regime/history` and the catalog regime definition. No mutation. | Climate regime advances in `src/farmbench/engine/weather.ts#createClimateSystem`. | `assertAdvancedSystemsState` bounds the climate seam. | Returns active regime, bounded history, last update day. | No posting. |
| `get_weather_forecast` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` order 5, domain `observe`, phase `*`. | `forecastWeatherWithConfidence(seed, targetDay, horizon, issuedDay)` with sensor tightening and `weather_premium` subscription bands. No mutation. Rejects `days` outside 1..7 with `INVALID_FORECAST_WINDOW`; no seed gives `WEATHER_SEED_UNAVAILABLE`. | None. | Forecast is a derived view; no state. | p10/p50/p90 bands labelled by `FORECAST_UNCERTAINTY_LABEL` in the observation path (`src/farmbench/engine/observe-alerts.ts#publishedForecastBand`). | No posting. |
| `manage_work_windows` | `src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries` order 108, domain `observe`, phase `M/A/E`. | `enable` calls `enableWorkWindows` (writes the optional `extendedSystems` work-window seam); `read` calls `assessWorkWindow` and `workWindowAlerts`. Unknown action returns `VALIDATION_ERROR`. | `src/farmbench/engine/work-windows.ts#advanceWorkWindowNight` caches tomorrow's flags. | Optional seam; absent means neutral reads. | Canonical codes `LIGHTNING_WINDOW`, `SMOKE_RESTRICTED`, `TRAFFICABILITY`, `OK`; enabling tool `manage_work_windows`. | No posting. |
| `get_events` | `src/farmbench/tools/registry/events.ts#eventsToolEntries` order 5, domain `events`, phase `*`. | `summarizeEventBreadth` (`summary`/`stages`), lifecycle chain stages (`chains`), or raw `state.events` with `eventStage`. No mutation. | Event lifecycle advances in `src/farmbench/engine/events.ts#createEventSystem`. | Events persist `startTick`/`expiresAtTick`. | Stage ladder watch→warning→onset→active→resolved. | No posting. |
| `get_profit_levers` | `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` order 151.5, domain `finance`, phase `*`, `readOnly: true`. | `visibleValidatedProfitOpportunities` + `fullOpportunityReport` + advisory specialty band. No mutation. | None. | `assertOpportunityAvailabilityCoverage` runs at module load. | Each lever carries `tool`, `label`, `requires`. | No posting. |

Argument normalization and validation: `normalizeToolArgKeys`
(`src/farmbench/tools/registry-types.ts`) mirrors snake_case ids before the handler; the
finance entries are a dry-run domain and therefore accept the `dry_run` flag, while
`get_weather_forecast` requires an explicit `days` integer.

## What the agent can actually see

- Named deadlines in the observation (`src/farmbench/engine/observe-alerts.ts#namedDeadlines`)
  include the RMA sales-closing day (`RMA_INSURANCE_DEADLINES.salesClosingDay` = 74,
  enabling tool `enroll_insurance`), the acreage-report day (196), premium day (227), the
  Dec 10 claim cutoff (344), and per-policy dates for every enrolled policy.
- The 14-day payable wall and a high-severity `cash_flow:payable_wall` finance alert are
  wired from `upcomingObligationItems` (`src/farmbench/engine/observe-views.ts`), with
  `project_cash_flow` named as the enabling tool.
- The insurance claim denial/block notices map to `appeal_insurance_denial`
  (`NOTICE_TOOL_BY_CODE` in `src/farmbench/engine/observe-alerts.ts`).

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| All eight orientation tools are registered once, provider-visible and phase-reachable | `src/farmbench/tools/registry.ts` spreads; `TOOL_BY_NAME` throws on duplicates; no placeholder flags on these entries | source-verified |
| The reads are state-derived and non-mutating (except the work-window `enable` config write) | handler bodies listed above | source-verified |
| The day-15 insurance sales-closing filing is not a named deadline; day 74 is | `src/farmbench/engine/observe-alerts.ts#namedDeadlines`; `src/farmbench/engine/compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS` | source-verified |
| A full 365-day orientation run builds without harness faults | not run | not re-probed |

## Findings

- **F16-07** (High): the operative crop-insurance filing deadline (day 15) is invisible in
  the deadline wall, while the later RMA sales-closing day (74) is shown. See
  [findings-and-fixes.md](findings-and-fixes.md).
- **F16-16** (Low): `get_insurance_status` publishes `aphHistory: []` and states APH is
  always the catalog constant, contradicting the harvest-history APH derivation in
  `enroll_insurance`.

## Stage verdict

The orientation surface is complete and state-derived. It is not misleading about weather,
climate, events or cash, but it does not disclose the one insurance deadline that decides
whether an indemnity can ever be paid.
