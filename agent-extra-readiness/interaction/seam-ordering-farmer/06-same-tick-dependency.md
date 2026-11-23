# Stage 6 — Same-tick dependency

## Question

When agronomy changes trafficability in a tick, does the scheduler see the new value in that same tick?

## Probe (all `--seed 1`, no live provider)

A controlled case uses `createRun({seed:'1'})`, injects an active `flood` event (`startTick: 0`, `expiresAtTick: 100000`), sets `fields[0].trafficable = true`, and queues an `active` `till` work order (`PROBE-FLOOD-1`) bound to the starting fleet machine and employed worker. The same input state is fed to (a) `scheduler.run` as shipped (stale order) and (b) `scheduler.run` after `agronomy.run` (fresh order), with the same `completedClock`/seed context.

| Observable | Canonical (scheduler first) | Fresh (agronomy first) |
|---|---|---|
| `fieldBefore` / value scheduler saw | `true` | `false` |
| `trafficableAfterAgronomy` | `false` | `false` |
| Work order status | **`complete`** | **`paused_weather`** |
| Pause reason | `null` | `field not trafficable` |

`--seed 1` evidence: the producer flips the field to non-trafficable in the tick (via `floodActive` at `agronomy.ts:809-810`), but the shipped consumer completes the till order on the stale `true`. The fresh-order counterfactual pauses it. This is a real divergence in work-order settlement, not a cosmetic flag.

A whole-year instrumented replay (wrapping `scheduler.run` and `agronomy.run` in `runTick`, 1460 ticks) found **9 ticks where the two vintages differ**, first examples: tick 228 (day 58, morning, `true → false`), tick 230 (day 58, evening, `false → true`), tick 255 (day 64, night, `true → false`), tick 260 (day 66, morning, `false → true`), tick 261 (day 66, afternoon, `true → false`), tick 268 (day 68, morning, `false → true`).

## What works

- The producer write (`agronomy.ts:921-922`) and the consumer reads (`scheduler/index.ts:383-399,522-529,827-836,869-878`) are both live, transactional, and observable; the dependency seam exists and can be instrumented without modifying source.
- The flood case shows the engine's trafficability gate itself is correct — the wrong decision comes purely from ordering.

## What is broken or missing for an AI agent

- The canonical order makes the guarantee false on every phase, and the divergence is rare enough (9/1460 ticks at seed 1) that an agent replaying a year would not notice it without instrumentation.
- A corrected order cannot be selected at runtime: `runTick` throws `tick systems must follow canonical order; scheduler is out of order` when the two systems are swapped without editing the constant.
- The agent's read tools show the post-tick value (fresh), while the scheduler used the pre-tick value (stale), so the agent has no honest account of its own work-order outcomes.

## Fix

1. Apply the stage-2 order change (constant + assembler) so this counterfactual becomes the shipped behavior.
2. Promote this exact flood probe into a regression test named for the producer-before-consumer invariant, asserting `paused_weather / field not trafficable` and recording the 9-tick drift count as a seed-1 baseline.
3. Update `lat.md/simulation.md#Tick ordering` and `lat.md/scheduler.md#Scheduling loop` to state the dependency explicitly.

## Evidence citations

`src/farmbench/engine/agronomy.ts#createAgronomySystem:809-819,921-922`; `src/farmbench/engine/scheduler/index.ts#runScheduler:383-399,522-529,827-836,869-878`; `src/farmbench/engine/tick.ts#validateSystemOrder:122-140`; probe `probe-seam.ts.out.sameTickCase` and `.yearReplay`.
