# Stage 1 — Orientation

Stage verdict: Fully supported by source — insurance status, obligations, cash-flow projection, climate/forecasts, work windows, events, and profit levers are registered with named enabling tools; runtime visibility was not probed.

## Scope

`get_insurance_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_climate`, `get_weather_forecast`, `manage_work_windows`, `get_events`, `get_profit_levers`.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_insurance_status`, `get_weather_forecast`); `src/farmbench/tools/registry/finance.ts#financeToolEntries` (`get_upcoming_obligations`, `project_cash_flow`); `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` (`get_climate`); `src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries`; `src/farmbench/tools/registry/events.ts#eventsToolEntries`; `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` | source-verified |
| Provider schema / fallback / aliases | `action`/`view` aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; closed schemas via `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | read-only; payable wall from `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | source-verified |
| Engine mutation | none | source-verified |
| Scheduler / Night caller | payable wall feeds `Observation.cashFlow` each round with a high-severity finance alert | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Observation | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` names deadline enabling tools | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/financial-report.ts#buildCashFlowReport`; `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified |

## Positive path

The agent sees policy status, deadlines, the payable wall, event stages, forecast confidence, and enabling tools before committing to coverage or prevention spending.

## Negative / guard path

Read-only tools bypass mutation locks; absent optional seams return neutral values; no claim is made about prompt-truncation visibility.

## Source citations

- `src/farmbench/tools/registry/observe.ts#observeToolEntries`
- `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`
- `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`

## Findings

No stage-specific finding.
