# 06 — Same-tick dependency

**Stage:** construct a case where agronomy changes trafficability and verify
the scheduler sees the new value in that same tick.

**Status:** Fail — the scheduler does **not** see the new value in the same tick.

## Method

The probes inject a soil condition (a legitimate engine input) and leave the
persisted `field.trafficable` flag as the previous tick would have left it, so
the tick under test is exactly the flip. The flip itself is computed by
`createAgronomySystem`, and the scheduler is wrapped (not replaced) so the value
it actually reads is recorded. All runs use `--seed 1`. The dispatcher path is
the real `end_phase` tool; the probe does not touch source.

## Result A — freeze arrives at the end of the tick

`probes/probe-02-same-tick-seam.seed1.out`, direction
`stale_true_after_freeze`:

| Reading | Value |
|---|---|
| Fresh soil truth before tick (`isTrafficable(field.soil)`) | `false` (`frozen`) |
| Persisted flag the scheduler receives | `true` |
| Scheduler saw (instrumented) | **`true`** |
| Agronomy wrote after the scheduler in the same tick | **`false`** |
| `consumerSawFreshProducerValue` (tick 1) | **`false`** |
| Scheduler saw on tick 2 | `false` |
| Observation after tick (`get_observation`) | `trafficable: false`, `trafficableSourceTick: 1` |

## Result B — thaw arrives at the end of the tick

Same probe, direction `stale_false_after_thaw`:

| Reading | Value |
|---|---|
| Fresh soil truth before tick | `true` (`trafficable`) |
| Persisted flag the scheduler receives | `false` |
| Scheduler saw | **`false`** |
| Agronomy wrote | **`true`** |
| `consumerSawFreshProducerValue` (tick 1) | **`false`** |
| Scheduler saw on tick 2 | `true` |

## Result C — the decision consequence

`probes/probe-05-order-progression.seed1.out` (canonical starting state,
active `till` order, field soil saturated at field capacity):

| Case | Order status | Progress |
|---|---|---|
| Stale flag `true` (what the scheduler gets after a natural freeze) | `active` | **39.29%** |
| Fresh flag `false` control | `paused_weather` | 0% (`field not trafficable`) |

So the inversion is not cosmetic: one tick of work is dispatched on ground the
producer has just declared untrafficable (or held a tick after it becomes
workable).

## Root cause

`CANONICAL_SYSTEM_ORDER` = `…, scheduler, agronomy, …`
(`src/farmbench/engine/tick.ts:26-43`), and `createStandardSystems` pushes the
scheduler before agronomy (`src/farmbench/engine/systems.ts:240`, `:255`).

## Fix

See [findings-and-fixes.md](findings-and-fixes.md) F1. Add a regression test
that injects the freeze/thaw state and asserts
`scheduler saw === trafficable written by agronomy this tick` (the probe shape
in `probe-02` can be lifted into `tests/unit/engine/`).

