# Stage 3 — Response

`respondToIncident` applies each playbook action exactly once, rejects repeats and insufficient funds, charges 1.5× after escalation, and applies real asset protection for flood/outage actions. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `respond_to_incident` (registry/emergency-response.ts:45-96) |
| Reachable | Pass | open/escalated incident + cash gate |
| Executed | Pass | `respondToIncident:348-448` records one action and posts a ledger entry |
| Effective | Pass | cash debited via `accountBalanceCents`; flood/outage asset flags set |
| Observable | Pass | `remainingActions`, `deadlineDay`, `contained`, `floodSafe`/`floodProtected` |
| Settled/durable | Pass | ledger + incident persisted; replay rejected by duplicate-action check |
| Repeatable | Pass | a second incident charges from its own record; duplicate action → `PRECONDITION_FAILED` |

## Complete trace

- **Public tool / schema:** `respond_to_incident` (order 95.2, `M/A/E`) args `incidentId`/`incident_id`, `action`; returns `contained`, `remainingActions`, `deadlineDay`, `lossPerDayCents`, `enablingTool`, `respondedByTick`.
- **Registration / predicate:** `emergencyResponseToolEntries` → `TOOL_REGISTRY` (registry.ts:174).
- **Handler:** `registry/emergency-response.ts:53-94`; on success also computes an advisory `scoreEventResponse` grade when a linked event severity exists.
- **Engine mutation:** `emergency-response.ts:366-383` rejects a repeat action, appends one action record, sets `status: contained` when all actions done; `:391-407` posts ledger; `applyPlaybookAssetEffect:171-206` sets `floodSafe`, `floodProtected`, `coldStore`.
- **Scheduler / Night:** escalation by `advanceIncidentsNight` (labor-system.ts:689) makes a late response cost 1.5× (emergency-response.ts:364-365).
- **Persisted state / invariants:** incidents, ledger, machinery/structure flags; ledger balance invariant.
- **Observation / alert:** `incidentAlerts` and response result disclose all next steps.
- **Ledger / NAV:** `repairs` debit and `cash` credit for the exact published cost (or 1.5× if escalated).
- **Source symbols:** `emergency-response.ts#respondToIncident:348`, `#applyPlaybookAssetEffect:171`; `registry/emergency-response.ts:57`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `INCIDENT_PLAYBOOKS`, `respondToIncident`, `incidentContainmentRate`, `emergencyResponseToolEntries`, `scoreEventResponse`. Historical stage analysis above is retained.
