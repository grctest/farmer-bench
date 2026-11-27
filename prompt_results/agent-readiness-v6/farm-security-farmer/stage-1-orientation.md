# Stage 1: Orientation — farm-security farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Fully functional** — status exposes controls, open alarms, patrol recency, cameras, deterrence and enabling tools.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Five tools, single registry spread | `farmSecurityToolEntries` `tools/registry/farm-security.ts:18-120`, spread `tools/registry.ts:175` | source-verified | pass |
| Four controls with costs/coverage/power flag | `SECURITY_CONTROLS` `farm-security.ts:22-51` | source-verified | pass |
| Status payload | `securityStatusView` `:459-501` returns controls (coverage, powered, daysRemaining), alarms, openAlarms, deterrence, exposure, failedPerimeterAssetIds, powered, patrolDaysRemaining, cameras | source-verified | pass |
| Observability of gaps | `securityAlerts` `:504-532` (open alarms high, failed perimeter medium with enabling tool) → `observe-views.ts:2878` | source-verified | pass |
| Automation/power status tools | `get_automation_status` `tools/registry/operations.ts:922+`; power alerts `observe-alerts.ts:1152-1153,1905-1906` | source-verified | pass |

## Complete trace
- **Tools/schemas**: install/patrol/raise/investigate domain `operations` phase `M/A/E`; status `*` read-only; aliases `siteId/site_id`, `controlId/control_id`, `alarmId/alarm_id` via `stringArgAny` (registry `:30-31,57,75,95`).
- **Engine/state**: `extendedSystems.security.{controls,alarms,lastPatrolYearIndex,lastPatrolDay}`.
- **Invariants**: `assertSecurityState` `invariants-extra.ts:1559` called `invariants.ts:132`.
