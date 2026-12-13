# Incidents and emergency response

Open/respond/loss lifecycle for emergency incidents. Result: **partially functional** (`E-07`).

Docs: [[runner-scripts#Scripted runs and runners#Emergency response playbooks]], [[invariants#Invariants#Foundation and extra]] (`assertIncidentState`).

## Sources

`src/farmbench/engine/emergency-response.ts`:

- `INCIDENT_PLAYBOOKS` (40-155): eight kinds with loss/day, deadline days and 2-4 priced actions (barn fire 45 000/day, flood 22 000, escape 8 000, spill 18 000, outage 12 000, hail 16 000, wind 14 000, replant 10 000).
- `openIncident` (361-426): rejects unknown kinds and a 12-incident cap (`MAX_INCIDENTS`), derives `INC-<year>-<day>-<six digits from seeded draw>` (374-375), records a high-severity notice, and reports `deadlineDay = day + deadlineDays`.
- `respondToIncident` (440-569): requires open/escalated, a known playbook action, no repeat, <= 8 actions; charges 1.5× once escalated; settles each action behind `incidentResponseOnceKey` (`repairs` debit / `cash` credit) so a dropped record heals from the journal rather than double-charging (466-520); containment is all-or-nothing over the playbook list (493).
- `advanceIncidentsNight` (619-731): posts one loss per missed deadline window, `lossPerDayCents × (1 − containment × 0.75) × compoundFactor`, behind `incidentLossOnceKey(incident, deadlineKey)`; it marks the deadline key, sets `escalated`, increments `lossCount`, and stops at `MAX_UNMITIGATED_LOSSES` = 4 (651-719). The journal is authoritative: a missing marker is healed instead of re-charged (665-679).
- `incidentAlerts` (734-760) and `incidentContainmentRate` (762-770).
- Tools: `src/farmbench/tools/registry/emergency-response.ts` (`open_incident`, `respond_to_incident`, `get_incident_status`).

## Assessment

Working as documented:

- One loss per deadline: the `elapsed <= deadlineDays` early return and the `now - lastLossAbsoluteDay < deadlineDays` guard, plus the once-key, mean a repeated Night cannot double-charge.
- Escalation is priced: `late = status === 'escalated'` charges 1.5× for actions taken after a loss.
- Ignoring an incident is strictly worse than responding: four losses at the full daily rate versus the action costs.
- A partial response reduces the loss by `containment × 0.75` where containment is the fraction of playbook actions done (178-185, 684-687).

### `E-07` (medium) Weak incident invariant and year-less deadline

- `src/farmbench/engine/state/invariants-extra.ts#assertIncidentState` (1953-1974) checks only: unique non-empty id, known kind, `openedDay` 1..365, action count <= 8, and `lossPosted` boolean. It does **not** validate `openedYearIndex`, `status` (a forged `'bogus'` passes), action records (`action`, date, cost), `lossCount`, `lossDeadlineKeys`, `eventId`, `severity`, `deadlineTick` or `respondedByTick`. A corrupt incident with a negative `lossCount` or duplicate actions passes the hub; `incidentContainmentFraction` then trusts `actions.length`.
- `incidentAlerts` reports `deadlineDay: incident.openedDay + profile.deadlineDays` (757) with no year, and `openIncident` can return `deadlineDay > 365` (414). Across a year boundary the alert names the wrong day, and a day-364 barn fire reports deadline 365+.
- `applyPlaybookAssetEffect` for flood `move_machinery` returns `machinery: { machines: ... }` (254-264) instead of spreading `state.machinery`, dropping `operatorQualifiedTiers` (a persisted FarmCore field, `types.ts:390-394`). A legal incident action can therefore erase operator qualification state.
- `respondToIncident` writes `status: contained ? 'contained' : 'open'` (497), downgrading an escalated incident to open after one action and re-arming the non-late price.

Exact fix: tighten `assertIncidentState` (status enum, opened year/day pair, action ids from the playbook with unique entries and clock-valid dates, `lossCount` 0..`MAX_UNMITIGATED_LOSSES`, unique bounded deadline keys, deadline/response ticks non-negative); publish an absolute deadline (`absoluteRunDay(openedYear, openedDay) + deadlineDays`) and derive year/day for alerts; spread `...state.machinery` in `applyPlaybookAssetEffect`; and preserve `escalated` unless the incident is contained (or document the de-escalation).

Regression: positive - each corrupt incident field throws at the hub, a flood `move_machinery` action keeps `operatorQualifiedTiers`, and an escalated incident stays escalated after one action; negative - a normal opened, responded and contained incident passes and its alert reports the correct year/day.
