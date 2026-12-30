# 04 — Producer system

**Stage:** trace `createAgronomySystem`; confirm it writes the state (for
example trafficability) that the scheduler consumes in the same tick.

**Status:** Pass for the producer itself — `createAgronomySystem` computes and
writes `field.trafficable` every tick; the problem is *when* it runs, not
*whether* it writes.

## Source trace

- `src/farmbench/engine/agronomy.ts:1282` — `createAgronomySystem(baseTempC, options)`
  returns `{ name: 'agronomy', run }`.
- `:1491` — soil truth: `isTrafficable(cropNutrients.soil)` or
  `tileReopensField(...)`.
- `:1500-1504` — `trafficable = !floodActive && (soilTrafficable || trafficOverride)`.
- `:1597` — the computed `trafficable` is written onto the updated field
  (`const updated = { ...field, ..., trafficable, ... }`).
- `:1365-1368` — the pass skips fields with `energyUse`, a fully-committed
  perennial block, an aquaculture pond, or a conservation-restricted lease; those
  fields keep their previous `trafficable` value (see F7).
- Assembled by `createStandardSystems` (`systems.ts:255`) as the `agronomy`
  TickSystem.

## What the probe showed

- `probes/probe-02-same-tick-seam.seed1.out`: when the injected soil is frozen
  (`isTrafficable` false), agronomy wrote `trafficable: false` in the same tick
  (`agronomyWroteTrafficableAfterTick: false`, reason `frozen`); when the soil
  was warm/dry it wrote `true`.
- Same for the saturated case in `probes/probe-05-order-progression.seed1.out`
  (`agronomyWroteTrafficableAfterScheduler: false`).

## What works

- The producer is complete and live: the flag is recomputed (not a cached
  constant), takes the flood override and tile-drainage reopen into account, and
  runs on every phase.
- It is deterministic for a fixed seed (see
  [07-determinism-replay.md](07-determinism-replay.md)).

## What is missing / broken for the AI agent

- The producer runs **after** its consumer in `CANONICAL_SYSTEM_ORDER`
  (`scheduler` index 3, `agronomy` index 4), so the value it writes is only
  seen by the scheduler on the *next* tick.
- No writer tick is persisted on the field, so no one can tell which tick
  produced the flag (see F2 / [01-orientation.md](01-orientation.md)).
- For the skipped field classes (`agronomy.ts:1365-1368`) the flag is never
  refreshed, so a pond/perennial field's `trafficable` may be a creation default
  forever.

## Fix

Run the soil/weather + trafficability derivation before the scheduler (see
[02-canonical-order.md](02-canonical-order.md)), and persist the writer tick on
the field so the observation can prove provenance.

