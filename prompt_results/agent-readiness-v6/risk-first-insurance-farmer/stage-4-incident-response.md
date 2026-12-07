# Stage 4 — Incident response

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Tools: `open_incident`, `respond_to_incident`, `get_incident_status`.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Playbooks | `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` | source-verified | Published kinds with actions, costs, deadlines. |
| Registration | `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries` | source-verified | Open/respond/status entries; action ids sourced from the playbook. |
| Open handler | `src/farmbench/engine/emergency-response.ts#openIncident` | source-verified | Bounded by `MAX_INCIDENTS`, emits notice, returns enabling tool. |
| Respond handler | `src/farmbench/engine/emergency-response.ts#respondToIncident` | source-verified | Charges cash, posts `repairs`/`cash`, applies asset effect. |
| Duplicate response | same (lines 443-445) | source-verified | Repeated action → `PRECONDITION_FAILED`. |
| Escalation cost | same (lines 441-442) | source-verified | Late actions cost 1.5×. |
| Night caller | `src/farmbench/engine/labor-system.ts:498` → `advanceIncidentsNight` | source-verified | Overdue incidents post unmitigated loss. |
| Loss cap | `MAX_UNMITIGATED_LOSSES` (line 162), `advanceIncidentsNight` (lines 589-638) | source-verified | Max 4 losses; one per deadline window; `lossDeadlineKeys` dedupes. |
| Alerts | `src/farmbench/engine/emergency-response.ts#incidentAlerts` | source-verified | Open/escalated incidents surfaced with remaining actions. |
| Invariants | `src/farmbench/engine/state/invariants-extra.ts` | source-verified | Incident records bounded. |

## Trace

- Exposed: exactly one entry per action; `respond_to_incident` rejects unknown action ids.
- Reachable: `openIncident` returns `remainingActions` and `enablingTool: respond_to_incident`.
- Executed: `respondToIncident` mutates `extendedSystems.incidents`, posts ledger, updates cash.
- Effective: containment fraction reduces the Night loss (`1 - containment*0.75`).
- Observable/recoverable: alerts show status and remaining actions; escalation is
  charged at 1.5× but actions remain allowed while `escalated`.
- Settled: one ledger posting per deadline key; capped at 4.
- **Gap (Low):** `incidentAlerts` does not expose `lossCount` or the posted loss
  total, so after the first escalation the agent cannot tell from alerts how many
  unmitigated losses have been charged. The ledger does recur per deadline window.

## Verdict

**Partially functional (source-supported).** Response and loss posting work; loss
recurrence observability is weak (F16-A, Low). Runtime not re-probed.
