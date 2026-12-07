# Findings and fixes

Ranked. Evidence classes: source-verified, committed-artifact, runtime-probed, historical.

## F113-01 - Medium - source-verified

**File/symbol:** `open_incident` handler (`tools/registry/emergency-response.ts:29-41`) calling [[src/farmbench/engine/emergency-response.ts#openIncident]].

**Why:** The trigger stage is caller-driven. The tool validates that `kind` is a documented playbook id, but it does not require an active event, hazard or field condition, so the agent can open any incident at will. That lets a run manufacture incidents (and a favorable `incidentContainmentRate` by opening cheap kinds and completing them), and it means the "incident command" loop is not grounded in the world's events. Event-driven incidents do exist (`events.ts:1117` passes an `IncidentDescriptor`), but they share the same record with no provenance distinction.

**Exact fix:** Require a matching active `state.events` entry (or a hazard/field state) before opening, or add a `selfReportedIncident` flag set only by the tool and exclude self-reported incidents from `incidentContainmentRate` and from event-response scoring. Pass the descriptor from the event when present.

**Positive regression:** `open_incident` with no active hazard is rejected with `NO_ACTIVE_EVENT`; an event-driven incident still opens and is scored. **Negative regression:** A genuine barn-fire event opens exactly one incident, and the containment rate counts only world-opened incidents.

## F113-02 - Low - source-verified

**File/symbol:** `respond_to_incident` handler (`tools/registry/emergency-response.ts:72-92`) and [[src/farmbench/engine/events.ts#scoreEventResponse]].

**Why:** `scoreEventResponse` has no ledger or state consumer, yet the tool labels it `responseBasis: 'event'` whenever a severity exists (line 91), reserving `ADVISORY_ONLY` for the no-severity case. This overstates the grade's authority even though the response action itself is consequential.

**Exact fix:** Always return `responseBasis: 'ADVISORY_ONLY'` alongside `responseScore`, or add `scoreAdvisory: true`; if the score should matter, wire it into a real outcome (e.g., reputation or next-event severity).

**Positive regression:** Every returned `responseScore` carries an advisory label unless a named ledger/state consumer reads it. **Negative regression:** A severity-linked response still reports the score and the real action cost.

## F113-03 - Low - source-verified

**File/symbol:** `openIncident` (`emergency-response.ts:410`), `respondToIncident` (`511`) and `incidentAlerts` (`676`).

**Why:** `deadlineDay` is computed as `day + deadlineDays` (or `openedDay + deadlineDays`) without year wrap, so an incident opened near day 365 reports a day beyond 365 (e.g., 366+), which is not a valid day in the 365-day calendar and confuses the agent's deadline reasoning.

**Exact fix:** Use `addInfoDays({yearIndex, day}, deadlineDays)` and publish `deadlineYearIndex`/`deadlineDay` (or an absolute day).

**Positive regression:** An incident opened on day 364 with a 2-day deadline reports day 1 of the next year. **Negative regression:** Mid-year deadlines are unchanged.
