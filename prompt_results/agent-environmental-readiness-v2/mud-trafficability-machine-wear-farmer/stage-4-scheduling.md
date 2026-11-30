# Stage 4 — Scheduling (trafficability farmer)

Verdict: **Cached-boolean gate** (`F-02`).

## What works

- **[S]** `scheduler/index.ts:832,1085,1445,1503` does refuse or pause an order when `!field.trafficable && !trafficOverrideFor(order)`, with a 'field not trafficable' reason at `:840`; paused orders auto-resume through the scheduler pause path (`:749-849`).
- **[S]** `trafficOverrideFor:592-593` is an explicit opt-in read from the order, so forced work is a deliberate agent choice.

## What is broken / missing for an AI agent

- **[S]** The predicate uses persisted `field.trafficable`, not `soilTrafficabilityReason(field.soil)`, so the scheduler can run on stale truth. The separate frozen-pause check in `machinery-system.ts:262` does not reach this gate.
- **[S]** `F-05`: the override is a free boolean (`field-work.ts:153-157`) with no priced consequence at order creation, even though wear/fuel uplifts apply later.

## Fix

Recompute trafficability from soil at activation and price the override through one typed accessor.

## Evidence

[S] `src/farmbench/engine/scheduler/index.ts:592-593,749-849,832,1085,1445,1503`, `src/farmbench/engine/machinery-system.ts:262`, `src/farmbench/tools/registry/field-work.ts:153-157`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Cached-boolean gate (`F-02`)** against current source: stage 'Scheduling'. Governing symbols re-verified in `src/`: `workWindowOperationForOrder`, `COLD_WEAR_MULTIPLIER`, `coverFractionForField`. Leading caveat: [High] `createWorkOrder` still maps only spray/harvest and the scheduler gates on the cached boolean.
