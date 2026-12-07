# Stage 1: Orientation

Does the agent see available machine/labor capacity before placing an order?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `capacity` observation + `get_action_capacity` |
| Reachable | Yes | Observation/capacity tool |
| Executed | Yes | `phaseCapacity` on live resources |
| Effective | Yes | Same derivation as dispatch |
| Observable | Yes | PhaseCapacity fields |
| Settled | n/a | Read-only |
| Repeatable | Yes | Pure |

## Trace

- Observation: `capacity` is included in `buildObservation` (`src/farmbench/engine/observe.ts:3248`).
- Derivation: `capacityResourcesForState` + `phaseCapacity` in the tail/observe views
  (`src/farmbench/engine/observe-views.ts:3633`, `1584`).
- Dispatch parity: the scheduler derives resources and `phaseCapacity` once per tick
  (`src/farmbench/engine/scheduler/index.ts:2089,2099`), and the dispatcher exposes the same
  `capacityResources` in envelopes (`src/farmbench/runner/dispatcher.ts:1440-1443`).
- Source symbol: `phaseCapacity` (`src/farmbench/engine/scheduler/capacity.ts:432`).
- Evidence class: source-verified.

## Verdict

Functional. The agent sees the same capacity numbers dispatch uses.
