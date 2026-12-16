# Seam ordering - agent-readiness audit

Lens: same-tick producers run before consumers in the canonical order.
Persona: an AI agent on a fixed-seed (`--seed 1`) season drives the four phases
and watches state that crosses system boundaries in one tick - especially
agronomy's trafficability, which scheduling is supposed to read.
Replaying the seed must not drift.

**Verdict: GAPS.** The canonical order and the order validator are real and
live, but the order puts `scheduler` *before* `agronomy`, so the scheduler
consumes last tick's trafficability while agronomy writes this tick's. The
producer-before-consumer guarantee is violated for the exact pair the lens names.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Trafficability is published with as-of stamps. |
| 2 | Canonical order | [02-canonical-order.md](02-canonical-order.md) | `scheduler` index 3, `agronomy` index 4. |
| 3 | Tick driver | [03-tick-driver.md](03-tick-driver.md) | `runTick` iterates the list and validates order. |
| 4 | Producer system | [04-producer-system.md](04-producer-system.md) | Agronomy writes `field.trafficable`. |
| 5 | Consumer system | [05-consumer-system.md](05-consumer-system.md) | Scheduler reads `field.trafficable`. |
| 6 | Same-tick dependency | [06-same-tick-dependency.md](06-same-tick-dependency.md) | Reads are one tick stale. |
| 7 | Determinism replay | [07-determinism-replay.md](07-determinism-replay.md) | Order is fixed; replay is stable. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | No ordering-sensitive artifact. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
