# Stage 3: Phase capacity

Is `phaseCapacity` the actual per-phase limit applied to orders?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Observation capacity; public barrel |
| Reachable | Yes | Scheduler/activation |
| Executed | Yes | Per tick and per activation |
| Effective | Yes | Used in queue decision |
| Observable | Yes | `fieldHours`, `crewHours`, etc. |
| Settled | Yes | Gates activation |
| Repeatable | Yes | Pure |

## Trace

- Implementation: `phaseCapacity` (`src/farmbench/engine/scheduler/capacity.ts:432-478`).
  Window hours from `phaseWindow` (`capacity.ts:458-459`), field hours from daylight or night
  lights (`capacity.ts:460-465`), crew/machine/truck hours (`capacity.ts:471-476`).
- Enforcement: activation computes `schedulableCrew` from `phaseCapacity(...)` and refuses to bind
  beyond `effectiveResources.machines` / `schedulableCrew`
  (`src/farmbench/tools/registry-work-order-activation.ts:1027-1080`).
- Dispatch: `scheduler/index.ts:2099` uses the same capacity for the tick.
- Note: at session boot the dispatcher computes `phaseCapacity(...)` and discards the result
  (`dispatcher.ts:395-398`) — LOW F04-1.
- Source symbol: `phaseCapacity` (`capacity.ts:432`).
- Evidence class: source-verified.

## Verdict

Functional. The computed limit is the applied limit in the activation and dispatch paths.
