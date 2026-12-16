# Stage 4 - Incident response

Verdict: **Partially functional**.

Goal: open/respond/status with exact playbook actions, cash costs, deadlines, containment, asset effects, one unmitigated-loss charge per missed deadline, recovery after escalation.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tools | `open_incident`, `respond_to_incident`, `get_incident_status` (`src/farmbench/tools/registry/emergency-response.ts:23,47,117`) | source-verified |
| Playbooks | `INCIDENT_PLAYBOOKS` (`src/farmbench/engine/emergency-response.ts:40`), distinct actions/costs/deadline/loss per kind | source-verified |
| Action once | `incidentResponseOnceKey` + ledger once key (`:432`) | source-verified |
| Overdue loss | one charge per deadline key (`incidentLossOnceKey` `:611`), capped at `MAX_UNMITIGATED_LOSSES` 4 | source-verified |
| Status after response | `status: contained ? 'contained' : 'open'` (`:500`) - an escalated incident loses its flag | source-verified |
| Late price | 1.5x only while `status === 'escalated'` (`:459`) | source-verified |
| Asset effects | `applyPlaybookAssetEffect` (`:191`) e.g. replant seed consumption | source-verified |
| Alerts | `incidentAlerts` (`:737`) with remaining actions and deadline | source-verified |
| Open without hazard | `openIncident` descriptor optional; `open_incident` tool passes none | source-verified |

## Gate results

- Exposed/reachable/executed: pass.
- Effective: pass for costs/losses; **partial** for status and hazard gating.
- Observable/recoverable: pass - alerts + recovery path; the late multiplier is lost after one response (F16-04).
- Settled/durable: pass - once keys.
- Repeatable: pass.

Finding: F16-04 (Medium).
