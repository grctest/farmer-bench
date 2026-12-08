# Findings and fixes

Ranked. Evidence classes: source-verified, committed-artifact, runtime-probed, historical.

## F113-01 - Medium - source-verified

**File/symbol:** `open_incident` handler (`tools/registry/emergency-response.ts:29-41`) calling [[src/farmbench/engine/emergency-response.ts#openIncident]].

**Why:** The trigger stage is caller-driven. The tool validates that `kind` is a documented playbook id, but it does not require an active event, hazard or field condition, so the agent can open any incident at will. That lets a run manufacture incidents (and a favorable `incidentContainmentRate` by opening cheap kinds and completing them), and it means the "incident command" loop is not grounded in the world's events. Event-driven incidents do exist (`events.ts:1117` passes an `IncidentDescriptor`), but they share the same record with no provenance distinction.

Correction: the record does carry provenance when the world opens it - `eventId`, `severity` and `deadlineTick` are persisted (`src/farmbench/engine/emergency-response.ts:314-316`, `380-386`) and `eventId` is used to look up the linked event's severity/stage for the advisory score (`tools/registry/emergency-response.ts:66-83`). What is missing is that no trigger or containment logic consults it: a self-reported incident and a world-opened one are counted identically by `incidentContainmentRate` (`src/farmbench/engine/emergency-response.ts:682-689`).

**Exact fix:** Require a matching active `state.events` entry (or a hazard/field state) before opening, or add a `selfReportedIncident` flag set only by the tool and exclude self-reported incidents from `incidentContainmentRate` and from event-response scoring. Pass the descriptor from the event when present.

**Positive regression:** `open_incident` with no active hazard is rejected with `NO_ACTIVE_EVENT`; an event-driven incident still opens and is scored. **Negative regression:** A genuine barn-fire event opens exactly one incident, and the containment rate counts only world-opened incidents.

Re-verified: `tools/registry/emergency-response.ts:29-41` still calls `openIncident` with no active-event or hazard check, and `events.ts:1117` is still the only world-driven caller (source-verified). Fix assessment: valid as written; the descriptor branch at `events.ts:1117-1121` must keep working, and a new persisted flag would also need an invariant entry in `assertIncidentState` (`src/farmbench/engine/state/invariants-extra.ts:1771-1792`).

## F113-02 - Low - source-verified

**File/symbol:** `respond_to_incident` handler (`tools/registry/emergency-response.ts:72-92`) and [[src/farmbench/engine/events.ts#scoreEventResponse]].

**Why:** `scoreEventResponse` has no ledger or state consumer, yet the tool labels it `responseBasis: 'event'` whenever a severity exists (line 91), reserving `ADVISORY_ONLY` for the no-severity case. This overstates the grade's authority even though the response action itself is consequential.

**Exact fix:** Always return `responseBasis: 'ADVISORY_ONLY'` alongside `responseScore`, or add `scoreAdvisory: true`; if the score should matter, wire it into a real outcome (e.g., reputation or next-event severity).

**Positive regression:** Every returned `responseScore` carries an advisory label unless a named ledger/state consumer reads it. **Negative regression:** A severity-linked response still reports the score and the real action cost.

Re-verified: `tools/registry/emergency-response.ts:71-92` still returns `responseBasis: 'event'` at line 91 whenever severity resolves, and `scoreEventResponse` (`src/farmbench/engine/events.ts:1376-1393`) has no other caller in `src/farmbench` (source-verified). The prompt's post-remediation note that "the advisory-only response score is disclosed" holds only for the no-severity path; the severity-linked path still claims `event` authority. Fix assessment: valid as written.

## F113-03 - Low - source-verified (scope corrected)

**File/symbol:** `openIncident` (`emergency-response.ts:410`), `respondToIncident` (`511`) and `incidentAlerts` (`676`).

**Why:** `deadlineDay` is computed as `day + deadlineDays` (or `openedDay + deadlineDays`) without year wrap, so an incident opened near day 365 reports a day beyond 365 (e.g., 366+), which is not a valid day in the 365-day calendar and confuses the agent's deadline reasoning.

**Exact fix:** Use `addInfoDays({yearIndex, day}, deadlineDays)` and publish `deadlineYearIndex`/`deadlineDay` (or an absolute day).

**Positive regression:** An incident opened on day 364 with a 2-day deadline reports day 1 of the next year. **Negative regression:** Mid-year deadlines are unchanged.

Re-verified: the three sites still compute `deadlineDay` as `clock.day + profile.deadlineDays` (`src/farmbench/engine/emergency-response.ts:410`, `511`) and `incident.openedDay + profile.deadlineDays` (`676`) with no year component (source-verified); persisted `openedDay` is invariant-bounded to 1..365 (`src/farmbench/engine/state/invariants-extra.ts:1783-1784`).

Correction (scope): the `respondToIncident` site (`511`) is worse than year wrap - it re-anchors the deadline on the response day, so responding to an already-overdue incident reports a fresh future deadline. Only the alert (`676`) anchors on the opening day.

Improved fix: Use `addInfoDays(infoDate(incident.openedYearIndex, incident.openedDay), profile.deadlineDays)` (`src/farmbench/engine/info-state.ts:296-316`) at all three sites and return `deadlineYearIndex` with `deadlineDay`; do not re-anchor at response time. Additional regression: an incident opened day 10 with a 2-day deadline, responded to on day 20, still reports the original deadline (day 12), not day 22.

## New findings (enhancement pass)

## NEW-01 - Medium - source-verified

**File/symbol:** `respondToIncident` (`src/farmbench/engine/emergency-response.ts:441-442`, `461-466`).

**Why:** The 1.5x late charge is keyed on `incident.status === 'escalated'` (`441-442`), but the updated record is written with `status: contained ? 'contained' : 'open'` (`462-466`). The first paid action on an escalated incident therefore silently de-escalates it: every later action on the same overdue incident is charged the base price, while `advanceIncidentsNight` still treats it as overdue and keeps posting unmitigated losses (`583-596`). The incident is late for losses but not for response costs, and the agent can halve the cost of the remaining actions by responding once after escalation. On the 3-action barn-fire playbook that is 50% off two of three actions.

**Exact fix:** Preserve the late state: `status: contained ? 'contained' : incident.status === 'escalated' ? 'escalated' : 'open'`, and derive `late` from that persisted escalation rather than from the pre-update status. If de-escalation on response is intended, then the Night loss must also stop for a responded incident - the two paths must agree.

**Positive regression:** After one overdue loss, every subsequent action on that incident is charged at 1.5x until it is contained. **Negative regression:** A fresh, non-overdue incident is still charged base cost and remains `open` after a partial response.

## Enhancement pass summary

| Finding | Disposition | Severity |
| --- | --- | --- |
| F113-01 | Confirmed (provenance claim corrected) | Medium |
| F113-02 | Confirmed | Low |
| F113-03 | Corrected (scope: response-time re-anchor) | Low |
| NEW-01 | New | Medium |

Counts: confirmed 3, corrected 1, invalidated 0, new 1. Runtime not re-probed; all dispositions are source-verified.
