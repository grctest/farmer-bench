# Stage 08 — Observation and alerts

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Status exposes condition, due day, overdue days, failure | `tools/registry/infrastructure.ts:332-387` | Full row plus `overdueDays`, `daysUntilDue`, `serviceFactor`, `enablingTool` | S |
| Next enabling tool | `infrastructure.ts:349-354` | repair when failed, inspect when overdue | S |
| Field block details | `infrastructure.ts:370-383` | gate code, ids, kinds, scope, enabling tool | S |
| Alert mapping | `engine/observe-alerts.ts:2247` | `INFRASTRUCTURE_FAILED` → `repair_infrastructure_asset` | S |

## Complete trace

- **Tool / schema**: `get_infrastructure_status`, `phase:'*'`, read-only, provider-visible.
- **Handler / read**: `infrastructure.ts:341-386`; no mutation.
- **Night caller**: none; observation rebuilt per round.
- **Observation / alert**: plus `get_drainage_status.infrastructureServiceFactor` (`864`).
- **Ledger / NAV**: read-only.
- **Evidence class**: S; no runtime probe.
