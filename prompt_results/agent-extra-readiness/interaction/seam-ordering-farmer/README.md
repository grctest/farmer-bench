# Seam ordering — agent-readiness audit

**Lens:** same-tick producers run before consumers in the canonical system order.
**Persona:** an AI agent on a fixed-seed (`--seed 1`) 365-day season driving the four
phases through the public tool surface, watching state that crosses a system
boundary inside one tick — above all agronomy's `field.trafficable`, which
scheduling is supposed to read.

**Method / constraint:** source-verified audit of the current checkout only.
Per operator instruction the fixed-seed dispatcher probe was **skipped** and no
test command was run; every finding therefore cites a file/symbol pair with its
live-caller chain (or a committed artifact), never a runtime observation.

**Verdict: GAPS — not resolved since the prior audit.** The canonical order and
its validator are real, fixed and live on every phase, but the order places the
consumer (`scheduler`, slot 3) **before** the producer (`agronomy`, slot 4).
The scheduler reads the previous tick's trafficability while agronomy writes the
current tick's — the exact producer/consumer pair the lens names. The lag is
deterministic, so replay does not drift, but no artifact proves the intended
producer-before-consumer guarantee.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Trafficability is published every phase, but its as-of stamp is the observation read clock, not the write tick. |
| 2 | Canonical order | [02-canonical-order.md](02-canonical-order.md) | `scheduler` slot 3, `agronomy` slot 4 — producer/consumer inverted. |
| 3 | Tick driver | [03-tick-driver.md](03-tick-driver.md) | `runTick` iterates the fixed list on every phase; it validates order and set, not producer-before-consumer semantics. |
| 4 | Producer system | [04-producer-system.md](04-producer-system.md) | Agronomy writes `field.trafficable` each tick from seeded soil/weather/flood/drainage, using the pre-advance clock. |
| 5 | Consumer system | [05-consumer-system.md](05-consumer-system.md) | `runScheduler` really reads `field.trafficable` and pauses/progresses work — but from the prior tick; manual resume is blind to it. |
| 6 | Same-tick dependency | [06-same-tick-dependency.md](06-same-tick-dependency.md) | No same-tick visibility exists: a field turned wet/flooded this phase is worked this phase; a drained field waits a phase. |
| 7 | Determinism replay | [07-determinism-replay.md](07-determinism-replay.md) | Same seed replays identically; the one-tick lag is itself deterministic and invisible to replay tests. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Ordering is settlement-relevant but no committed artifact demonstrates producer-before-consumer. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings
(1 High, 3 Medium, 3 Low) with exact file/symbol fixes and a
**Resolved since prior audit** section.

## Evidence labels

- **source-verified** — read in this checkout; cited with file + symbol + line.
- **committed-artifact** — doc/test/golden artifact present in the repo (read, not executed).
- **historical** — prior report / CHANGELOG lead only; re-verified, never trusted on its own.
- **runtime-probed** — none (probe skipped by operator instruction).
