# Stage 5 — Compound disaster

Do storm campaigns add real outage steps
(`COMPOUND_DISASTER_CAMPAIGNS`, `INCIDENT_PLAYBOOKS`)?

## Verdict: Fully functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `COMPOUND_DISASTER_CAMPAIGNS` (`src/farmbench/engine/weather-compound-disasters.ts:37`), `INCIDENT_PLAYBOOKS` (`emergency-response.ts:36`) |
| Reachable | Yes | `arm_disaster_campaign` (`tools/registry/events.ts:293`) |
| Executed | Yes | Night campaign steps injected (`events.ts:866-904`) |
| Effective | Yes | `power_outage` step maps to the `power_outage` event (`events.ts:733-744`) |
| Observable | Yes | Triggered events and outage notices |
| Settled | Yes | Grid cut through `reportGridOutage` |
| Repeatable | Yes | Deterministic schedule |

## Per-stage trace

- Campaigns contain `power_outage` steps, e.g. `derecho_recovery`
  (`weather-compound-disasters.ts:51-57`), `wet_spring_chain` (91-96),
  `hail_replant_squeeze` (125-129).
- `compoundDisasterSchedule` lays out offsets/durations
  (`weather-compound-disasters.ts:215-245`).
- The event system injects each step on its start day as an event
  (`events.ts:866-904`).
- `GRID_OUTAGE_EVENT_IDS` includes `power_outage` (`events.ts:426-429`), so the
  step reaches `reportGridOutage` (`events.ts:1138-1148`). This is F-01,
  resolved.
- `INCIDENT_PLAYBOOKS.power_outage` offers `start_generator` and
  `check_cold_chain` (`emergency-response.ts:84-100`).

## What works

A compound campaign's outage step really cuts the grid, and there is a
storm-outage playbook. Fully functional.
