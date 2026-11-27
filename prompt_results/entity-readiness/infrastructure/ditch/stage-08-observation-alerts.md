# Stage 08 — Observation and alerts

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `get_infrastructure_status` discloses condition, due day, overdue days, failed state | `tools/registry/infrastructure.ts#getInfrastructureStatus:332-387` | Each asset row includes full asset fields plus `overdueDays`, `daysUntilDue`, `serviceFactor`, `serviceAvailable`, `enablingTool` | S |
| Next enabling tool | `infrastructure.ts:349-354` | `repair_infrastructure_asset` when failed, `inspect_infrastructure_asset` when overdue, `null` otherwise | S |
| Field block reasons | `infrastructure.ts:370-383` | `blockingCode`, `failedAssetIds`, `failedKinds`, `scope`, `enablingTool` | S |
| `buildObservation` / alerts | `engine/observe-alerts.ts:2247` maps `INFRASTRUCTURE_FAILED` → `repair_infrastructure_asset`; `buildObservation` aggregates alerts/notices (CA `tools.md#Observations`) | Live notice-to-tool hint | S/CA |

## Complete trace

- **Tool / schema**: `get_infrastructure_status` is `phase:'*'`, read-only, provider-visible; no required args.
- **Handler / read**: `infrastructure.ts:341-386`; no mutation.
- **Scheduler / Night caller**: none; observation rebuilt per round.
- **Persisted state / invariants**: read-only over `state.extendedSystems.infrastructure`.
- **Observation / alert**: `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` / kind-specific notice; `get_drainage_status` exposes `infrastructureServiceFactor` (`infrastructure.ts:864`).
- **Ledger / NAV**: read-only; no posting.
- **Evidence class**: S/CA; no runtime probe.
