# The incident-command responder farmer

## Verdict
**Playable with manual fallback.** Incidents live under `extendedSystems.incidents`, so their ids are collected by the records directory (kind `incident`) and `respond_to_incident` now gets an incident picker; every available incident tool is in More Tools and Manual. The missing piece is the incident-command surface: deadline, containment, remaining actions and loss are still only Inbox text.

## Player loop
1. Watch events, alerts and deadlines for an active fire, flood, spill, outage or replant squeeze.
2. Open the incident (or receive it from the event system) and read its kind, remaining playbook actions, deadline day and containment rate.
3. Execute each playbook action before the deadline, paying its cash/inventory cost once and watching the remaining-action count fall.
4. Contain the incident to bound losses; an overdue day charges the published loss once.
5. Advance the clock and repeat; a second incident must charge separately.

## Required actions
- Orientation: `get_events`, `get_events_summary`, `get_incident_status`.
- Open: `open_incident` with a documented kind (`barn_fire`, `flood`, `animal_escape`, `chemical_spill`, `power_outage`, `hail`, `wind`, `replant_squeeze`).
- Respond: `respond_to_incident` with `incidentId` and one playbook `action` from the remaining list.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
`IncidentState` is stored under `extendedSystems.incidents`, so `records.ts` emits kind `incident` and `entity-options.ts` supplies `IncidentId`/`incident_id` (and the camel/snake plural variants). Every available tool is also a specialist action in More Tools (`action-catalog.ts:624-640`; `GameScreen.tsx:816-824`). Enum pickers appear only when the tool schema publishes an enum (`action-catalog.ts:462-495`); Manual additionally derives an `action` enum from the tool description when one is written there (`tool-form-overrides.ts:31-52`).

| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Read active hazards (`get_events`, `get_events_summary`) | Partial - More Tools reads | Yes | Generic job only | Alerts/deadlines are plain text; no incident grouping |
| Read incident status (`get_incident_status`) | Partial | Yes - no args | Generic job only | Output is Inbox text; no incident board, countdown or containment view |
| Open incident (`open_incident`) | Partial | Yes - kind field | Generic job only | The eight kinds are a picker only if the schema publishes an enum |
| Respond to incident (`respond_to_incident`) | Partial | Yes - incident picker; `action` text or derived enum | Generic job only | The action list is not sourced from the incident's remaining actions |
| Deadline / loss evidence | Partial - deadline tab text | Partial - Inbox text | Generic job only | No per-incident deadline, loss-per-day or remaining-action checklist |
| Advance phase (`end_phase`) | Covered | Yes | Generic job only | None |

## Critical gaps
1. **No incident command surface.** `get_incident_status` returns incidents, playbook progress, alerts, containment percentage and the enabling tool, but the inbox renders it as a text blob. There is no countdown, action checklist or cost preview.
2. **`open_incident` may still be free text.** A kind picker appears only if the schema publishes an enum; otherwise the eight valid kinds are prose the player must remember.
3. **`respond_to_incident` action is not state-derived.** Manual can derive an enum from the description (`tool-form-overrides.ts:31-52`), but neither mode lists the incident's actual `remainingActions` or their costs.
4. **Alerts are not actionable cards.** Guided's Alerts tab renders plain text (`journal-panel.tsx:243-259`), and alert-derived suggestions carry no `actionId` (`suggestions.ts:71-83`), so "Handle respond_to_incident" cannot open anything.
5. **No loss accounting feedback.** The player cannot see contained-versus-overdue loss, the response cost actually posted, or a post-incident summary.
6. **The records directory is bounded.** At 800 records, depth 8 and 200 per array (`records.ts:10-13`), a busy state can truncate later incidents.
7. **The AI cockpit is generic.** It launches a run with provider, model, seed and days, with no persona brief, incident feed or intervention.

## Recommended UX
1. Add an **Incident command** card: active incidents with kind, severity, deadline countdown, containment %, loss per overdue day, remaining actions with costs, and a Respond button per action.
2. Make `incidentId` a picker (already possible via records) and `action` an enum sourced from `remainingActions`.
3. Add a Guided "Handle incident" chore that opens the same card, plus "Report an incident" with a kind picker.
4. Link alert and deadline rows to the incident card instead of printing text.
5. Add a post-incident summary (actions taken, cost, loss avoided/incurred, containment rate) to the journal.
6. Give the AI cockpit a persona brief and a structured live decision feed.

## Priority
P2 - the response path is reachable in Manual and More Tools; the remaining gap is incident-specific UX and state-derived choices.

## Acceptance script
1. Start a fixed-seed, 365-day farm.
2. In More Tools or Manual, call `get_incident_status`; confirm incidents and containment appear as Inbox text.
3. Call `open_incident` with `kind=flood`; confirm an incident id, remaining actions and deadline are returned.
4. Open `respond_to_incident`; confirm the incident field is a picker once an incident exists and that `action` is free text or a derived enum.
5. Respond with a valid playbook action; confirm the remaining-action count falls and the cost posts once.
6. Advance past the deadline and confirm one overdue loss charges once, not repeatedly.
7. Repeat for a second incident and confirm separate accounting.
8. Confirm no incident card or countdown exists (regression case).

## Core dependencies (out of scope)
- No core tool is missing for incident command; `INCIDENT_PLAYBOOKS`, `respondToIncident`, `incidentContainmentRate` and `emergencyResponseToolEntries` have live callers.
- The event-response score is disclosed as advisory-only; no ledger or state effect is claimed for it.
- If remaining-action data or deadline handling is wrong, that is an engine fix, not a frontend one.

## Post-pass update
- **What changed:** The first pass said the response action was unreachable in Manual because `incident_id` was hidden. Incident ids are now part of the records directory, entity fields render instead of disappearing, every available tool is in More Tools, and the plan queue accepts specialist calls. The verdict moved from **Not playable** to **Playable with manual fallback**.
- **What still blocks it, frontend-fixable:** no incident command card (countdown, containment, remaining actions/costs); no state-derived action enum; alert suggestions are inert; no post-incident loss summary.
- **What still blocks it, core dependencies:** none blocking. The advisory-only response score and any playbook/deadline data defects are engine concerns.
