# Stage 1 — Orientation

Do observation tools surface current capacity resources, dispatch slots and idle capacity before purchase?

## Intent (docs)

`lat.md/scheduler.md#Capacity`: crew, machines and trucks bound how much work a phase can absorb.

## Source-verified

- `src/farmbench/engine/observe.ts#buildObservation:2544` publishes a `capacity` view with `active`/idle slots; `observe-views.ts:3134` derives it from `capacityResourcesForState(state)`. **[source-verified]**
- `tools/registry/scheduler.ts#get_action_capacity` reports the same derived slots. **[source-verified]**

## Verdict

**Works.** The agent can see capacity and enabling purchase tools before investing. No finding on this stage.
