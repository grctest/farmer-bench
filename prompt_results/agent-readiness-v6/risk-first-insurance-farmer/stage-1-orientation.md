# Stage 1 — Orientation

## Scope

`get_insurance_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_climate`, `get_weather_forecast`, `manage_work_windows`, `get_events`, and `get_profit_levers`. Verify actual deadlines, payable horizons, event stages, and named enabling tools.

## Run frame

Seed `1` (target), ruleset `standard`, opening scenario `createRun` (year 0, day 1, morning), horizon 365 days. Source-only; no dispatcher probe.

## Verdict

**Fully functional** as an orientation surface (source-verified). Every read resolves through `TOOL_REGISTRY`, is provider-visible and callable from day 1, and publishes the deadlines, windows and enabling tools the persona needs. No runtime behaviour was probed.

## Evidence matrix

| Gate | Public tool (schema) | Registration / availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_insurance_status` (generated `get_` read schema) | `observe` domain, order 29, phase `*`, `readOnly` via `get_*`; no `prerequisite`/`available` gate | `observeToolEntries` | none (pure read) | none | reads `insurance.policies`, `programsState.applications`, funds | same data also shapes alerts | none | `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `insuranceToolEntries` | source-verified |
| Exposed | `get_upcoming_obligations` (declared schema: `horizonDays`/`horizon_days` 1–365, `dry_run`) | `finance`, order 26.5, phase `*`, `readOnly: true` | `financeToolEntries` | none | reads what `insuranceBillingNight`, `leaseRentNight`, `propertyTaxNight`, `settleDueNonCropPremiums`, `payrollPenaltyNight` will post | reads `scheduled`, `obligations`, `termLoans`, `insurance.policies`, `leases`, `labour.wagesPayableCents`, property tax accrual | `upcomingNamedDeadlines`, `planningDeadlines`, signup window | none | `src/farmbench/tools/registry/finance.ts#financeToolEntries`, `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | source-verified |
| Exposed | `project_cash_flow` (declared schema: `horizonDays`/`horizon_days`, `dry_run`) | `finance`, order 26.6, phase `*`, `readOnly: true` | `financeToolEntries` | none | same obligation source | reads cash, debt, operating line | returns `basis: payables_only`, `shortfallCents`, `coveredByLineCredit` | `historicalLedgerCashFlow` from `buildCashFlowReport` | `src/farmbench/engine/financial-report.ts#buildCashFlowReport` | source-verified |
| Exposed | `get_climate` (generated read schema) | `climate`, order 114, phase `*`, `readOnly: true` | `advancedSystemsToolEntries` | none | `advanceClimateState` writes `state.climate` at year boundaries (`createClimateSystem`) | reads `climate.regime`, `history`, `lastUpdate*`; catalog `regimes.json` | regime/history readout | none | `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`, `src/farmbench/engine/weather.ts#createClimateSystem` | source-verified |
| Exposed | `get_weather_forecast` (generated read schema) | `observe`, order 5, phase `*`; rejects `days` outside 1–7 | `observeToolEntries` | none | reads `forecastWeatherWithConfidence` off the seeded truth (`dailyWeather`/`weatherForField`) | reads `extendedSystems.infoNetwork` sensors/subscriptions for band tightening | coarse band free; `weather_premium` gives detailed 80% band; `enablingTool: subscribe` when coarse | none | `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence`, `tightenForecastInterval` | source-verified |
| Exposed | `manage_work_windows` (generated schema; `action` enable/read, `fieldId`) | `observe`, order 108.0, phase `M/A/E`; `enable` seeds the seam, `read` is read-only | `workWindowToolEntries` | `enableWorkWindows` writes `extendedSystems.workWindows`; `read` mutates nothing | Night caches next-day flags through `advanceWorkWindowNight` (called from labor Night pass) | reads cached work-window flags, field trafficability | `assessWorkWindow` returns `LIGHTNING_WINDOW`/`SMOKE_RESTRICTED`/`TRAFFICABILITY`/`OK`; `workWindowAlerts` | none | `src/farmbench/engine/work-windows.ts#assessWorkWindow` | source-verified |
| Exposed | `get_events` (generated read schema; `action` `summary`, `chains`, or `list`) | `events`, order 5, phase `*` | `eventsToolEntries` | none | `createEventSystem` writes `state.events`; auto-opens incident records | reads `state.events` | `summarizeEventBreadth` stages (onset/active/etc.), chain stages | none | `src/farmbench/engine/events-breadth.ts#summarizeEventBreadth` | source-verified |
| Exposed | `get_profit_levers` (declared schema: `focus`) | `finance`, order 151.5, phase `*`, `readOnly: true` | `profitLeversToolEntries` | none | reads `visibleValidatedProfitOpportunities` | reads opportunities derived from current farm state | `opportunityReport` explains availability | advisory band flagged `settlementAuthority: false` | `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` | source-verified |

## Trace notes

- **Registry and dispatch.** All eight entries are in `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`), pass `isAgentAdmitted`, and appear in `availableToolsForState` from day 1 because none of them carries a phase limitation that excludes the opening phase or a `prerequisite`/`available` predicate. Dispatch validates through `validateToolArgs` against the per-tool `validationInputSchema`; `normalizeToolArgKeys` mirrors snake_case into camelCase.
- **Deadlines are visible without a tool call.** `buildObservation` merges `namedDeadlines` (`src/farmbench/engine/observe-alerts.ts#namedDeadlines`) into `Observation.deadlines` on a 60-day horizon (`NAMED_DEADLINE_HORIZON_DAYS`), including the RMA sales-closing day (run day 15), RMA acreage-report day (137), premium-due day (168) and Dec 10 claim cutoff (285), each with an enabling tool where applicable. `get_insurance_status` republishes `rmaDeadlines` and the adjuster descriptor.
- **Payable wall.** `upcomingObligationItems` aggregates scheduled payable kinds (`contractor_booking`, `lease_payment`, `coop_capital_call`, `crop_share`), obligations, term loans, premium items, lease rent, wages, property tax and co-op calls within the horizon, and sorts by due ordinal. It feeds `Observation.cashFlow` at a 14-day horizon and `project_cash_flow` at the requested horizon. **Defect found here:** the crop-insurance premium line applies the subsidy a second time — see F-RF-02 in [findings-and-fixes.md](findings-and-fixes.md).
- **Event stages.** `get_events` exposes the raw list, breadth summary (`stage`, magnitudes, affected systems) and lifecycle chain stages. Auto-opened incidents from events (`events.ts`) are separately readable through `get_incident_status`.
- **Named enabling tools.** Every alert/notice reference is normalised through `noticeEnablingTool` → `resolveEnablingTool` and validated with `validateRegisteredToolReference`; the deadline rows name `enroll_insurance`, `file_acreage_report`, `report_crop_loss`, `get_upcoming_obligations`, etc.
- **SAT/NAV.** Orientation tools are read-only; none posts ledger or NAV effects.

## Findings touched

- F-RF-02 (High): crop-insurance premium line on the payable wall is `premiumCents × (1 − subsidyPct)` while the Night charge is `premiumCents`.

## Not verified at runtime

- No fixed-seed dispatcher call was made, so the shape of the returned envelopes and the exact alert ordering are source-derived only.

