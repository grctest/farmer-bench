# Stage 1 - Orientation

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `get_insurance_status`, `get_upcoming_obligations`, `project_cash_flow`,
`get_climate`, `get_weather_forecast`, `manage_work_windows`, `get_events`,
`get_profit_levers`.

## Evidence matrix

| Gate | Result | Tool | Registration | Handler / readout | Deadlines and enabling tools | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | Pass | `get_insurance_status` | one entry in `observe.ts` | status projection of policies | shows policy deadlines | `src/farmbench/tools/registry/observe.ts:1188` | source-verified |
| Exposed | Pass | `get_upcoming_obligations` | one entry in `finance.ts` | `upcomingObligationItems(state, horizon)` | 30-day default horizon, overdue flags | `src/farmbench/tools/registry/finance.ts:1010`; `engine/finance/obligations-night.ts:67-...` | source-verified |
| Exposed | Pass | `project_cash_flow` | one entry | cash projection | - | `finance.ts:1076` | source-verified |
| Exposed | Pass | `get_climate` | one entry | climate regime | - | `tools/registry/advanced-systems.ts:2700` | source-verified |
| Exposed | Pass | `get_weather_forecast` | one entry | dated forecast | - | `observe.ts:496` | source-verified |
| Exposed | Pass | `manage_work_windows` | one entry | work-window read | names enabling tools on closure | `tools/registry/work-windows.ts:22` | source-verified |
| Exposed | Pass | `get_events` | one entry | event list with `startTick`/`expiresAtTick` | bounded event windows | `tools/registry/events.ts:49`; `state/invariants.ts:1564-1580` | source-verified |
| Exposed | Pass | `get_profit_levers` | one entry | opportunity list, relevance-sorted, phantom tools dropped | - | `tools/registry/profit-levers.ts:21`; `profit-opportunities.ts:1031-1066` | source-verified |
| Reachable | Pass | payable wall | obligations report aggregates payroll, scheduled payables, recorded obligations, term loans, crop premiums, non-crop renewals, RMA dates, landlord rents | no mutation | `LEASES_RENT_DAYS = [1, 215]` | `obligations-night.ts:64,67-290` | source-verified |
| Effective | Pass | dated information | the wall lists only items inside the horizon and marks overdue ones, each with an enabling tool where one exists | - | - | `obligations-night.ts:75-88` | source-verified |
| Observable | Pass | events | event windows are invariant-checked (`expiresAtTick > startTick`) | - | - | `invariants.ts:1564-1580` | source-verified |

## Notes

- The payable wall is the defensive agent's main board: it reconciles premium,
  rent, payroll, loan and program obligations against real Night postings
  (stage 6).
- No read tool was executed.
