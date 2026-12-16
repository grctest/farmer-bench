# Stage 1 - Orientation

Goal: trafficability, growth stage, pending inputs, work-order resume conditions and the next enabling tool.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_field_status`, `get_crop_guide`, `get_observation`, `get_action_capacity` (observe domain, phase `'*'`) | committed-artifact |
| Reachable | pass | no farm-state prerequisite beyond an opening farm | source-verified (registry pattern) |
| Executed | pass | reads project live state; `getCropGuide` publishes stage alias map and prose | committed-artifact |
| Effective | pass | trafficability from one soil gate (`isTrafficable`), stage/GDD from the stand, resume conditions on the order | committed-artifact |
| Observable / recoverable | pass | work-window statuses with enabling tools; `pendingInputs` lists undelivered orders | committed-artifact |
| Settled / durable | n/a | read-only | - |

## Trace

- Tools: `get_field_status`, `get_crop_guide`, `get_observation`, `get_action_capacity`.
- Owner symbols: `src/farmbench/tools/registry/observability.ts#getFieldStatus`, `#getCropGuide`; `src/farmbench/engine/work-windows.ts#assessWorkWindow`.
- Mutation: none. Ledger/NAV: none.

## Findings

None.
