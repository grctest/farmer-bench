# Stage 5 - Observable and recoverable

**Gate:** observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Owner status payload | `ownerStatusPayload` reports fatigue, stress, sleep debt, hours and guardian-dog fields (`src/farmbench/engine/wellbeing-system.ts:389-445`) | source-verified |
| Labour status publishes owner hours | `ownerHoursStatusForState` adds remaining hours against budget and cap plus `ownerHoursAfterBinding` projection (`src/farmbench/engine/labor-system.ts:145-155`; `capacity.ts:570-585`) | source-verified |
| Org chart discloses span usage | `orgChart` nodes carry `directReports`; `delegationView` filters supervisors (`delegation.ts:108-140`) | source-verified |
| Specific rejection codes | `OWNER_HOURS_EXCEEDED` with `enablingTool: 'end_day'`; `OPERATOR_EXHAUSTED` with `enableTool: 'rest_worker'` for hands (`registry-work-order-activation.ts:292-315`) | source-verified |
| Rejections are non-destructive | refusal returns the original `state` object | source-verified |

## Trace

- Public tool/action: `get_owner_status`, `get_delegation_status`, `get_org_chart`, `get_action_capacity`.
- Registry entry: observe, delegation and labour entries.
- Schema: read-only.
- Availability predicate: `'*'` phases for reads.
- Handler: observation builders.
- Engine mutation: none.
- Scheduler/Night caller: `buildObservation` reads.
- Persisted state/invariants: read-only projections.
- Observation/alert: payloads above.
- Ledger/NAV settlement: none.
- Exact source symbols: `ownerStatusPayload`, `ownerHoursStatusForState`, `delegationView`.
- Evidence class: source-verified.

## Assessment

Pass. The agent can see hours used/remaining, cap, projected next binding, span usage and worker availability, and every refusal names a recovery tool.
