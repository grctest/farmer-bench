# Stage 1 — Trigger (only documented events open incidents)

**Verdict: auto-open path is correct and bounded; the public manual opener
bypasses it entirely (INC-03).**

## Evidence matrix

| §3 gate | Evidence (source-verified) | Symbol / file |
|---|---|---|
| Exposed | `open_incident` (M/A/E, order 95.1) validates only `isIncidentKind(kind)` | `tools/registry/emergency-response.ts:19-43` |
| Reachable (auto) | Event system maps flood/fire/hail/wind/derecho/replant_squeeze/power_outage (+storm outage ids) → incident kinds, deduped by `NOTICE-INCIDENT-<KIND>-<year>-<day>` | `engine/events.ts:1096-1137` |
| Reachable (manual) | **No precondition:** any of 8 kinds opens a real, loss-bearing incident with no event, asset, or stand state required | `emergency-response.ts:37` → `engine/emergency-response.ts:357-422` |
| Executed | `openIncident`: cap check, seeded id `INC-<year>-<day>-<draw>`, notice `NOTICE-<id>`, descriptor (eventId/severity/deadlineTick) only from auto path | `engine/emergency-response.ts:364-421` |
| Effective | Manual incident is immediately Night-loss-bearing (stage 4) and its actions can set asset flags / mint replant seed lot (stage 2) | `engine/emergency-response.ts:184-280,557-650` |
| Observable | Result returns `incidentId, remainingActions, deadlineDay, lossPerDayCents, enablingTool` | `:406-420` |
| Repeatable | **Fail:** draw keyed by `(seed, day, kind)` only → same kind+day re-open duplicates the id (INC-02); lifetime cap 12 (INC-01) | `:370-371,367-369` |

## Complete trace

Auto: `createStandardSystems` includes `createEventSystem` when an events
catalogue is supplied (`engine/systems.ts:160-162`) → tick rolls/stages
catalogue events → `stageForTick` trigger block (`events.ts:913-1159`) →
kind map (`:1097-1111`) → dedupe by handoff notice id (`:1113-1116`) →
`openIncident(base, kind, clock, seed, {eventId, severity,
deadlineTick: event.expiresAtTick})` (`:1117-1121`) → handoff notice
`INCIDENT_<KIND>_OPENED` with enabling tool (`:1123-1136`). Storm/grid
outage events additionally call `reportGridOutage` (`:1138-1160`).

Manual: dispatcher → `open_incident` → `isIncidentKind` (8 kinds,
`emergency-response.ts:169-171`) → `openIncident(state, kind, clock, seed)`
with **no descriptor and no state predicate** (registry `:37`). Consequences
an agent can buy deliberately: flood `move_machinery` sets `floodSafe=true`
on **every** machine and `sandbag` sets `floodProtected=true` on **every**
structure for 3,500c/2,500c flat (`engine/emergency-response.ts:250-269`) —
the infrastructure prep path instead stamps selected assets with a
through-day (`infrastructure-assets.ts:1569-1634`, consumed at first flood
exposure `:1641-1697`); `replant_squeeze.order_seed` mints a 100-unit
`seed-<crop>` lot (crop falls back to `'corn'`) even with no failed stand
(`:190-211`). Ignoring a manually opened incident is not free either: Night
charges real `losses` (stage 4).

Labour note (in scope only as capacity): incident actions have no
worker/owner-capacity predicate in `respondToIncident` — cost is cash only.

## Findings attached

- INC-03 (Medium): manual invention + fleet-wide/no-precondition effects.
- INC-01/INC-02 (High/Medium): cap and duplicate-id repeatability failures.
