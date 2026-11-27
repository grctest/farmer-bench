# Stage 1 — Orientation

Stage verdict: **Fully functional by source**.

## Scope

`get_insurance_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_climate`, `get_weather_forecast`, `manage_work_windows`, `get_events`, `get_profit_levers`.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `get_insurance_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_climate`, `get_weather_forecast`, `manage_work_windows`, `get_events`, `get_profit_levers`. | source-verified |
| Reachable | `get_insurance_status` (observe.ts:1133), `get_upcoming_obligations` (finance.ts:805), `project_cash_flow` (finance.ts:859), `get_events` (events.ts:42). | source-verified |
| Executed | Registered once each; obligations use `upcomingObligationItems`, deadlines are named and enabling-tool checked. | source-verified |
| Effective | Views derive from policy, payable and event state; no caller-supplied deadline. | source-verified |
| Observable/recoverable | Named deadlines and notices carry enabling tools validated by `validateRegisteredToolReference`. | source-verified |
| Settled/durable | No ledger write from reads. | source-verified |
| Repeatable/economical | Read policy status, a 14-day payable wall and an extreme-weather forecast before buying coverage. / A stale enabling tool reference is rejected at registry install by `enabling-tool-integrity.ts`. | source-verified |

## Complete trace

- **Public tool / action and schema:** `get_insurance_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_climate`, `get_weather_forecast`, `manage_work_windows`, `get_events`, `get_profit_levers`.
- **Registration and availability predicate:** `get_insurance_status` (observe.ts:1133), `get_upcoming_obligations` (finance.ts:805), `project_cash_flow` (finance.ts:859), `get_events` (events.ts:42).
- **Handler:** Registered once each; obligations use `upcomingObligationItems`, deadlines are named and enabling-tool checked.
- **Engine mutation:** Views derive from policy, payable and event state; no caller-supplied deadline.
- **Scheduler / Night caller:** No mutation; insurers/obligations settle at Night through wired systems.
- **Persisted state and invariants:** Policies, notices and obligations persist; `assertInsuranceState` bounds records.
- **Observation / alert:** Named deadlines and notices carry enabling tools validated by `validateRegisteredToolReference`.
- **Ledger / NAV / settlement:** No ledger write from reads.

Exact source symbols: src/farmbench/tools/registry/observe.ts; src/farmbench/tools/registry/finance.ts#financeToolEntries; src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems; src/farmbench/engine/observe-alerts.ts#noticeEnablingTool; src/farmbench/engine/state/invariants-insurance.ts.

## Positive path

Read policy status, a 14-day payable wall and an extreme-weather forecast before buying coverage.

## Negative / guard path

A stale enabling tool reference is rejected at registry install by `enabling-tool-integrity.ts`.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
