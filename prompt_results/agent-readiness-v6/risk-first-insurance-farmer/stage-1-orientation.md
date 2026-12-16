# Stage 1 - Orientation

Verdict: **Fully functional**.

Goal: insurance status, obligations, cash projection, climate/weather, work windows, events and levers are readable with real deadlines and enabling tools.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Insurance status | `get_insurance_status` in `observeToolEntries` (`src/farmbench/tools/registry/observe.ts`), decoded non-crop policies and 7-day claim hold | source-verified |
| Payable wall | `get_upcoming_obligations` -> `upcomingObligationItems` (`src/farmbench/engine/finance/obligations-night.ts`); the same items feed `Observation.cashFlow` each round | source-verified |
| Cash projection | `project_cash_flow` over `buildCashFlowReport` (`src/farmbench/engine/financial-report.ts`) | source-verified |
| Climate/weather | `get_climate` (`advanced-systems.ts`), `get_weather_forecast` with p10/p50/p90 | source-verified |
| Work windows | `manage_work_windows` (`src/farmbench/tools/registry/work-windows.ts:22`) with smoke/lightning/trafficability codes and restart delay | source-verified |
| Events | `get_events` with start/end window (`marketEventReadout`), stage ladder | source-verified |
| Levers | `get_profit_levers` (`profit-levers.ts`) | source-verified |
| Enabling tools | `noticeEnablingTool` normalizes every hint | source-verified |

Read-only stage: no mutation, so settlement gates are n/a.

No findings at this stage.
