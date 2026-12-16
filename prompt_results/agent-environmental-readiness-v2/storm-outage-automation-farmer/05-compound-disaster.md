# Stage 5 — Compound disaster

Question: do storm campaigns add real outage steps?

## What works

- **source-verified** `src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS`
  declares multi-hazard campaigns, and `compoundDisasterSchedule`/`activeCompoundDisasters`
  schedule and report them.
- **source-verified** `src/farmbench/engine/events.ts` treats `power_outage` and every
  `STORM_OUTAGE_EVENT_IDS` member as grid-outage events: it calls `reportStormGridOutage` /
  `reportGridOutage`, opens a matching `power_outage` incident with a handoff notice, and
  stacks a `compoundFactor` on overlapping hazards.
- **source-verified** `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` has a
  `power_outage` playbook whose `check_cold_chain` action exists; `openIncident` is
  seed-derived and bounded at `MAX_INCIDENTS` (12).

## Gaps

- The outage length from a compound step is still `stormOutageDays('storm', severity)` (at
  most 4 nights from severity), not the campaign's declared duration; the campaign adds
  hazards, not a longer outage model.
- No playbook action restores power; `respond_to_incident` mitigates losses but the grid
  restore remains a timer.

## Fix

- `src/farmbench/engine/events.ts`: pass the campaign step's declared duration into
  `reportGridOutage` so a named campaign outage is longer than a routine storm.
