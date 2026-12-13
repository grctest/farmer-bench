# Stage 1 - Orientation

Prompt stage 1: do observation tools surface the cross-system state
(trafficability, field readiness) the agent relies on before and after a tick?

## What works

The agent can see field trafficability and field readiness from several read
surfaces, and they all read persisted state rather than a hidden oracle:

- `buildObservation` publishes one field block per field with `trafficable`,
  `soilWaterMm`, `soilTemperatureC`, `gddAccrued` and stand stage -
  `src/farmbench/engine/observe-views.ts:2732` (`projectFieldBlocks`),
  assembled in `src/farmbench/engine/observe.ts:3703-3737`.
- The same observation carries a per-field trafficability table with the work
  window verdicts: `trafficabilityByFieldId` rows with `trafficable`, `reason`,
  `sprayCode`, `harvestCode`, plus `worstCase` -
  `src/farmbench/engine/observe-views.ts:1904-1916`.
- `get_field_status` returns `trafficable`, soil water/temperature,
  `trafficabilityReason`, drainage, water-filled pore space and the field's
  water budget - `src/farmbench/tools/registry/observability.ts:500`,
  `590`, `641`.
- `get_field_microclimate` and `get_spray_stop_status` both assess the work
  window from `field.trafficable` - `observability.ts:2397`, `2841`.
- Work-window state is cached once per Night by the labor system -
  `src/farmbench/engine/work-windows.ts:148-186`,
  `src/farmbench/engine/labor-system.ts:553` - and alerts surface it
  (`workWindowAlerts`, `work-windows.ts:374`), including the mud-work wear
  warning in `src/farmbench/engine/observe-alerts.ts:1571`.

So before a tick the agent can read "is this field trafficable now, and is the
spray/harvest/outdoor window open", and after a tick it can re-read the same
surfaces. That is the orientation loop the prompt asks for.

## What is broken or missing

1. **The writer-tick stamp is not a writer tick (SO-02).**
   `FieldObservation` documents `trafficableSourceTick` as "Tick of the
   agronomy pass that last wrote `trafficable`" and `trafficableAsOf` as the
   stamp of "that same agronomy pass" - `src/farmbench/engine/observe.ts:960-964`.
   The builder writes `clock.ticks` and the *current* year/day/phase at
   observation time - `observe.ts:3736-3737`. Nothing in agronomy writes either
   field (`grep trafficableSourceTick` over `src/` returns only these two
   lines). The stamp is therefore always the read clock, not the write clock,
   and fields agronomy skips (`agronomy.ts:1301-1308`: energy-use, fully
   committed, pond and conservation fields) can carry a value many seasons old
   under a fresh stamp.

2. **One row mixes two trafficability authorities (SO-06).**
   `get_field_status` reports `trafficable: field.trafficable` (the cached
   flag) next to `trafficabilityReason: soilTrafficabilityReason(field.soil)`
   (recomputed from live soil) - `observability.ts:590`, `641`. The same mix
   appears in `observe-views.ts:1904-1908`. Because the flag is only refreshed
   by agronomy, a row can read `trafficable: true` with reason `saturated`, or
   the reverse, and the agent has no basis label telling it which one dispatch
   will use.

3. **No surface discloses which gate uses which source.** Booking tools gate on
   live soil (`src/farmbench/tools/registry-work-orders.ts:653-657`), dispatch
   gates on the cached flag (`scheduler/index.ts:965-968`), and the manual
   resume advisor gates on neither (`tools/registry/scheduler.ts:1530-1549`).
   The orientation surface shows one number and none of those three consumers.

## Fix

- Persist a real writer stamp when agronomy writes `trafficable`
  (`agronomy.ts:1534`), or rename the published fields to
  `observedAtTick`/`observedAt` so they stop claiming to be the source
  (`observe.ts:960-964`, `3736-3737`).
- Publish one trafficability authority per row (flag and live reason together
  with a `basis` label), or derive both from the same helper so a row cannot
  contradict itself (`observability.ts:590-641`, `observe-views.ts:1904-1916`).
- Add a short basis note to field readouts: "dispatch uses the last agronomy
  pass's flag; booking re-checks live soil".
