# Stage 1 - Orientation

Question: can the agent see trafficability, growth stage, pending inputs, work-order resume conditions and the next enabling tool before acting?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Field status | `get_field_status` | field registry entry | `src/farmbench/tools/registry/field-work.ts` | source-verified (registration) |
| Crop guide | `get_crop_guide` | catalog guide rows | `src/farmbench/tools/registry/foundation.ts` | source-verified (registration) |
| Observation | `get_observation` | `buildObservation` | `src/farmbench/engine/observe.ts` | source-verified (symbol) |
| Action capacity | `get_action_capacity` | capacity tool | `src/farmbench/tools/registry/scheduler.ts` | source-verified (registration) |
| Weather/work window | engine | `workWindowGateForOrder` | `src/farmbench/engine/labor-system.ts:590-600` | source-verified |
| Resume conditions | scheduler | `observedConditionsForOrder`, `applyResumeDecisionPlan` | `src/farmbench/engine/scheduler/index.ts:2400-2450` | source-verified |
| Opportunities | observation | `visibleValidatedProfitOpportunities` | `src/farmbench/engine/profit-opportunities.ts` | source-verified |
| Enabling tools on rejection | shared | result `enablingTool` fields | e.g. `registry-work-orders.ts:2485-2613` | source-verified |

## What works

- The scheduler's Night pass derives per-order resume observations (weather, operator availability, phase) and applies resume decisions, recording resume telemetry; a paused order is not silently lost.
- Work-order activation results carry an explicit activation view with `activate_work_order` as the enabling tool when no machine/operator is supplied, and capacity failures queue with a `queuedReason`.
- Capacity is state-derived (`capacityResourcesForState`) and the field-hour window is bounded by machine/daylight, with the crew reserve charged once.
- Opportunity and observation surfaces exist for discovery.

## What is broken or missing

- `get_field_status`, `get_crop_guide` and `get_action_capacity` handlers were verified as registered, not traced field by field; whether they expose trafficability and pending inputs exactly as the stage asks is unconfirmed without a probe.
- The observation surface is broad; I did not enumerate every crop alert.
- No blocking orientation defect was found in source.

## Verdict for this stage

Partially verified: the capacity/resume/activation plumbing is real; the specific status fields were not exhaustively traced.

## Fixes

- Add a per-field readout row (trafficability, stage, pending inputs, resume condition, next enabling tool) and assert it in a status test.

## Regression scenarios

- Positive: a paused weather order shows its observed condition and resumes when the window opens.
- Negative: no status field is caller-controlled.
