# Stage 1 — Orientation — crops-only farmer

**Verdict: Fully functional. Evidence: source-verified.**

The agent must see trafficability, growth stage, pending inputs, work-order resume conditions and the next enabling tool via `get_field_status`, `get_crop_guide`, `get_observation`, soil/weather views and `get_action_capacity`.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Engine / observation | Evidence |
|---|---|---|---|---|
| Exposed | `get_field_status`, `get_crop_guide`, `get_observation`, `get_action_capacity`, soil/weather views | registered across field/observe/scheduler/weather groups | `engine/observe-views.ts` + `engine/observe.ts#buildObservation` | source-verified |
| Reachable | all reads | phase-free; field ownership required | standard vs `realism_v1` noted in README:13–14 | source-verified |
| Opportunity discovery | `get_observation` | `selectObservedOpportunities` reserves persona-critical slot (`:618–635`) | 8-slot slice with relevance ordering | source-verified (CRO-04 resolved) |
| Next tool | alerts/deadlines | `engine/observe-alerts.ts#noticeEnablingTool` | enabling tools validated by `enabling-tool-integrity.ts` | source-verified |

## Trace

- **Exposed / reachable:** all orientation tools provider-visible and phase-free.
- **Executed / effective:** read-only, derived from persisted field/crop/work-order state.
- **Observable / recoverable:** trafficability, growth stage, pending inputs and resume conditions published; alerts name enabling tools.
- **Settled / durable / repeatable:** no mutation; stable across ticks.

## What works
The stale opportunity-crowding gap is fixed: persona-critical sell-side levers are protected in the observation slice.

## What is broken or missing
No orientation-stage finding. Zone capability is not disclosed at tool level (CRO-03, stage 4).

## How to fix
See CRO-03 (publish `ruleset`/`zoneCapable` in field status).
