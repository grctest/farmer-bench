# Stage 4 — Containment

`incidentContainmentRate` reports the contained share, and one overdue open incident posts exactly one loss charge at Night, scaled by the containment fraction, then escalates so the charge cannot repeat. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_incident_status` publishes `containmentPct`, incidents, alerts |
| Reachable | Pass | a deadline passes with an open incident |
| Executed | Pass | `advanceIncidentsNight` posts one `losses` debit / `cash` credit |
| Effective | Pass | loss = `lossPerDayCents × (1 − 0.75 × containment)` changes cash |
| Observable | Pass | `incidentAlerts` severity high with remaining actions and deadline day |
| Settled/durable | Pass | `lossPosted`, `lastLossDay`, `status: escalated` persisted |
| Repeatable | Pass | escalated status excludes the incident from further Night charges |

## Complete trace

- **Public tool / action:** `get_incident_status` (order 95.3, read-only, phase `*`); no tool manually posts a loss.
- **Registration / predicate:** `emergencyResponseToolEntries` → `TOOL_REGISTRY`; Night call is automatic.
- **Handler:** `get_incident_status` (registry/emergency-response.ts:107-116) returns `incidentContainmentRate` and alerts.
- **Engine mutation:** `incidentContainmentFraction` (emergency-response.ts:161-168) counts completed actions; `advanceIncidentsNight:451-506` posts one ledger entry per overdue open incident and flips status to `escalated`.
- **Scheduler / Night:** `labor-system.ts:689` calls `advanceIncidentsNight(next, clock)` inside the Night pass; `finance.md` documents Night settlement ordering.
- **Persisted state / invariants:** `IncidentState.lossPosted/lastLossDay/status`, ledger; `accountBalanceCents` keeps cash consistent.
- **Observation / alert:** `incidentAlerts` (emergency-response.ts:509) and `buildObservation` feed alerts.
- **Ledger / NAV:** one `losses` debit and balancing `cash` credit; no second recovery mint.
- **Source symbols:** `emergency-response.ts#incidentContainmentRate:538`, `#advanceIncidentsNight:451`, `#incidentContainmentFraction:161`; `labor-system.ts:689`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `INCIDENT_PLAYBOOKS`, `respondToIncident`, `incidentContainmentRate`, `emergencyResponseToolEntries`, `scoreEventResponse`. Historical stage analysis above is retained.
