# Seam-ordering farmer

Audit of the "same-tick producer runs before consumer" lens for
`prompts/extra-prompts/interaction/07-seam-ordering-farmer.md`.
Re-derived from current source and fixed-seed (`--seed 1`) probes on 2026-12-29.

## Verdict

**Fail — the canonical system order runs the consumer (`scheduler`) before the
producer (`agronomy`), so the scheduler's trafficability gate reads the previous
tick's flag.** The producer itself writes the flag correctly, the tick driver is
deterministic and enforces the published order exactly, and the agent can see
trafficability in `get_observation` — but the same-tick producer-before-consumer
guarantee the prompt asks about is not live. Work can progress for one tick on a
field that agronomy has just marked untrafficable (or be paused a tick after it
thaws).

- **What works**: `createAgronomySystem` computes and writes `field.trafficable`
  (`src/farmbench/engine/agronomy.ts:1500`, `:1597`); `runTick` drives every
  tick through the single canonical set and rejects divergent/out-of-order
  assemblies (`src/farmbench/engine/tick.ts:83`, `:148`); fixed-seed replay is
  bit-identical (`probe-03`); `get_observation` and `get_fields` surface
  trafficability (`probe-01`).
- **What fails the lens**: `CANONICAL_SYSTEM_ORDER` places `scheduler` at index 3
  and `agronomy` at index 4 (`src/farmbench/engine/tick.ts:26-43`). The scheduler
  gates work on `field.trafficable` (`src/farmbench/engine/scheduler/index.ts:986`,
  `:1259`, `:1834`, `:1912`), which is the value agronomy wrote on the *previous*
  tick. `probe-02` records the scheduler reading `true` while agronomy wrote
  `false` in the same tick; `probe-05` shows a till order advancing 39.3% on a
  saturated field in that tick while the fresh-flag control pauses with
  `paused_weather`.
- **Observability blind spot**: `trafficableSourceTick` / `trafficableAsOf` in
  `buildObservation` are stamped from the observation clock, not from the tick
  agronomy wrote the flag (`src/farmbench/engine/observe.ts:6207-6208`). The
  agent is told the flag is "as of this tick" even when the scheduler's decision
  in that tick used the previous one.

## Stage matrix

| # | Stage | Status | Key evidence |
|---|---|---|---|
| 1 | [Orientation](01-orientation.md) | Partial | `probe-01`; stamp is cosmetic (`observe.ts:6207`) |
| 2 | [Canonical order](02-canonical-order.md) | Fail | `probe-01` (scheduler idx 3 < agronomy idx 4) |
| 3 | [Tick driver](03-tick-driver.md) | Partial (enforces inverted order) | `probe-01` reorder throws; `facade.ts:344` |
| 4 | [Producer system](04-producer-system.md) | Pass | `agronomy.ts:1500/:1597`; `probe-02` |
| 5 | [Consumer system](05-consumer-system.md) | Fail | `probe-02`; `scheduler/index.ts:986` |
| 6 | [Same-tick dependency](06-same-tick-dependency.md) | Fail | `probe-02` both directions; `probe-05` |
| 7 | [Determinism replay](07-determinism-replay.md) | Pass | `probe-03` hashes + staleness sequence match |
| 8 | [Evidence and settlement](08-evidence-and-settlement.md) | Partial | `probe-04`; reference artifact is stale and ordering-blind |

## Findings at a glance

1. **High** — `CANONICAL_SYSTEM_ORDER` runs `scheduler` before `agronomy`; the
   scheduler consumes the previous tick's `field.trafficable` (`probe-01`,
   `probe-02`, `probe-05`; `tick.ts:26`, `scheduler/index.ts:986`).
2. **Medium-High** — `trafficableSourceTick` / `trafficableAsOf` are stamped
   from the observation clock, not the producer tick, so they cannot expose (and
   actively misstate) the consumer lag (`probe-01`, `probe-02`; `observe.ts:6207`).
3. **Medium** — The booking gate uses fresh `isTrafficable(field.soil)` while the
   scheduler gate uses the persisted flag, so the two authorities disagree for a
   tick (`registry-work-orders.ts:1100` vs `scheduler/index.ts:986`;
   `tests/unit/engine/enh-slice-06.test.ts:89`).
4. **Medium** — Scheduler resume conditions (`observedConditionsForOrder`) read
   agronomy-produced soil temperature/moisture on the same stale tick
   (`scheduler/index.ts:550`, calls at `:1865`, `:1968`, `:2499`).
5. **Medium** — The committed seed-1 reference year is stale relative to the
   current single-mode config (`ruleset: "standard"` vs `resolveRunConfig` =
   `realism_v1`), harvested 0 crop lots, and carries no ordering telemetry
   (`probe-04`; `docs/reference/scripted-year-baseline.json`).
6. **Low** — `lat.md/simulation.md#Tick ordering` never publishes a
   producer-before-consumer contract; it only lists the fixed order, which
   matches the code. The prompt's claimed guarantee is not documented.
7. **Low** — `agronomy` skips writing `trafficable` for energy, pond, perennial
   and conservation fields (`agronomy.ts:1365-1368`), leaving the flag at its
   creation default.

Full severity-ranked detail and file/symbol fixes:
[findings-and-fixes.md](findings-and-fixes.md).
Method, evidence classes and the 365-day limitation:
[verification.md](verification.md).

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-orientation.md](01-orientation.md)
- [02-canonical-order.md](02-canonical-order.md)
- [03-tick-driver.md](03-tick-driver.md)
- [04-producer-system.md](04-producer-system.md)
- [05-consumer-system.md](05-consumer-system.md)
- [06-same-tick-dependency.md](06-same-tick-dependency.md)
- [07-determinism-replay.md](07-determinism-replay.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
- Probes:
  - [probe-01-orientation-canonical-order.seed1.ts](probes/probe-01-orientation-canonical-order.seed1.ts)
  - [probe-02-same-tick-seam.seed1.ts](probes/probe-02-same-tick-seam.seed1.ts)
  - [probe-03-determinism-replay.seed1.ts](probes/probe-03-determinism-replay.seed1.ts)
  - [probe-04-year-evidence.seed1.ts](probes/probe-04-year-evidence.seed1.ts)
  - [probe-05-order-progression.seed1.ts](probes/probe-05-order-progression.seed1.ts)

## Documentation anchors

- `lat.md/simulation.md#Tick ordering` (line 17) — the 16-slot order and the
  `runTick` / `createStandardSystems` / `standardSystemNames` contract.
- `lat.md/simulation.md#Determinism` (line 25) — seed-addressed draws and
  byte-identical replay.
- `lat.md/architecture.md#Rulesets and comparability` (line 43) — fixed system
  set for comparable seasons.
- `lat.md/scheduler.md#Scheduling loop` (line 57) — `createSchedulerSystem` →
  `runScheduler` and its gates.
- `lat.md/weather.md#Work windows` — trafficability thresholds and work-window
  gating (supporting context).
