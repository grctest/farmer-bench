# Stage 1 — Orientation

Do observation tools surface the cross-system state (trafficability, field readiness) the agent relies on before and after a tick?

## Verdict: Functional

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `get_fields`, `get_field_status`, `manage_work_windows` |
| Registration/availability | observe domain, phase `'*'` |
| Handler | field read views |
| Engine mutation | none |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | `state.fields[].trafficable` |
| Observation/alert | `trafficable`, `trafficabilityReason`, work-window statuses |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/tools/registry/observe.ts:367`; `src/farmbench/tools/registry/observability.ts:550`, `601`, `2779` |
| Evidence class | source-verified |

## Trace

`get_fields` returns trafficability and GDD (`observe.ts:367`); `get_field_status` publishes `trafficable` and `trafficabilityReason` from `soilTrafficabilityReason(field.soil)` (`observability.ts:550`, `601`), and `manage_work_windows` calls `assessWorkWindow(state, field.trafficable)` (`observability.ts:2779`). The agent can see the cross-system state before and after a tick. It cannot see *which tick produced* the value, which matters for stage 6.
