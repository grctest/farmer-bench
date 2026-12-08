# Stage 6 - Defaults

Are `DEFAULT_CAPACITY_RESOURCES` only a baseline overridden by live state?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Exported constant. |
| Reachable | Yes | Default argument of `createSession` and `capacityResourcesForState`. |
| Executed | Yes | Every session. |
| Effective | Partial | Crew/machines overridden; trucks always recomputed; `base.trucks` never used for stateful callers. |
| Observable | Yes | Reported crew/machines/trucks. |
| Settled/durable | N/A | Derived. |
| Repeatable | Yes | Deterministic. |

## Trace

- **Definition:** `capacity.ts#DEFAULT_CAPACITY_RESOURCES` (78-82): `{ crew: 2, machines: 1, trucks: 1 }`.
- **Override:** `capacityResourcesForState` (326-389) spreads `base` then sets `crew: 1 + employed` (372), `machines` from serviceable fleet or `base.machines` when none owned (374-377), and `trucks: serviceableTrucks` unconditionally (381).
- **Callers:** `createSession` (`dispatcher.ts`, 380), `get_action_activation` context (`dispatcher.ts`, 1440-1443), `get_action_capacity` (scheduler.ts, 199-203), dispatch (`index.ts`).
- **Source symbol:** `src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES`.
- **Evidence class:** source-verified.

## Result

Partial. Live state overrides the baseline for crew and machines (with a no-fleet fallback for machines). `base.trucks` is dead for every caller that goes through `capacityResourcesForState` - stateless callers included, because an empty state yields 0 serviceable trucks: a farm with no serviceable truck gets 0 truck hours even though the default says 1. Only a direct `phaseCapacity(clock, DEFAULT_CAPACITY_RESOURCES)` caller sees the 1. The docs describe the truck count as "fallback, never a floor" (`lat.md/scheduler.md#Capacity`), so the live behavior is intentional, but `DEFAULT_CAPACITY_RESOURCES.trucks` is then misleading (finding F11-4, Low, corrected in the enhancement pass).
