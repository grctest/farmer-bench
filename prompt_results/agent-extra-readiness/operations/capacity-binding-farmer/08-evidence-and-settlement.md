# 8. Evidence that binding is live

**Verdict: PARTIAL (runtime-probed).**

## Contract / docs

`lat.md/scheduler.md#Capacity` — hiring or buying kit raises binding capacity; `lat.md/tools.md#Observations` — capacity reaches the agent.

## Evidence

| Probe (bun, seed 1) | Result |
|---|---|
| `capacityResourcesForState(state with all machines condition:0)` | `{crew:1, machines:0, trucks:0}` |
| `capacityResourcesForState(state with machinery.machines=[])` | `{crew:1, machines:1, trucks:0}` (no-state fallback) |

- **source-verified** — live callers of `capacityResourcesForState` are in `src/farmbench/engine/scheduler/index.ts:620,1854` and the capacity report; `schedulableCrewSlots` is exported publicly but has no live `src/` caller (CB-02).
- **runtime-probed (committed-artifact)** — values above show real slot derivation on current source.

## What works

Slot counts now follow the serviceable fleet and are observable; seed-neutral queueing is enforced structurally.

## What is broken / missing

One published helper is dead (CB-02) and one activation path still returns `OK` for a queued order (CB-03). A full-season seed-1 seed-inventory trace was not captured.

## Fix

Apply CB-02/CB-03 fixes in `findings-and-fixes.md`; capture a seed-1 trace comparing seed inventory at creation vs activation.
