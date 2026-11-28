# Stage 1 — Orientation

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`get_insurance_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_climate`, `get_weather_forecast`, `manage_work_windows`, `get_events`, `get_profit_levers`; deadlines, payable horizons, event stages and named enabling tools.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | named tools registered once in their groups. | source-verified |
| Reachable | phase prerequisites and policy/obligation state. | source-verified |
| Executed | `buildObservation` projects persisted deadlines and obligations. | source-verified |
| Effective | `upcomingObligationItems` and alerts derive from ledger/clock. | source-verified |
| Observable/recoverable | named deadlines and enabling tools. | source-verified |
| Settled/durable | read-only; no cash effect. | source-verified |
| Repeatable/economical | read-only and repeatable. | source-verified |

## Complete trace

- **Public tool / action and schema:** `get_insurance_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_climate`, `get_weather_forecast`, `manage_work_windows`, `get_events`, `get_profit_levers`.
- **Registration and availability predicate:** Insurance/finance/info domains; reads phase `'*'`.
- **Handler:** Handlers project current state; `noticeEnablingTool` attaches enabling tools.
- **Engine mutation:** None.
- **Scheduler / Night caller:** Read-only; Night systems post obligations.
- **Persisted state and invariants:** Observations rebuilt per round.
- **Observation / alert:** Deadlines, payable horizon and event stages with enabling tools.
- **Ledger / NAV / settlement:** Read-only.

Exact source symbols: src/farmbench/tools/registry/insurance.ts#insuranceToolEntries; src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems; src/farmbench/engine/observe-alerts.ts#noticeEnablingTool.

## Positive path

Read insurance status, upcoming obligations and weather triggers before committing to coverage.

## Negative / guard path

Confirm notices reference only registered enabling tools; no onset-only visibility.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
