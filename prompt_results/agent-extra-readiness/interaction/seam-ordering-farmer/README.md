# Seam-ordering farmer

Audit of the "same-tick producer runs before consumer" lens for
`prompts/extra-prompts/interaction/07-seam-ordering-farmer.md`.
Re-derived from current source and fixed-seed (`--seed 1`) probes on 2026-12-29;
all findings fixed and re-verified on 2026-12-31.

## Verdict

**Pass — the producer (`fieldConditions`) now runs before the consumer
(`scheduler`), so the scheduler's trafficability and soil gates read the current
tick's values.** The canonical order carries a `fieldConditions` slot at index 3
between `events` and `scheduler` (index 4); it settles field weather, soil water
and the upcoming work-window cache, then writes `field.trafficable` together with
`trafficabilityWrittenTick` for every field class. `agronomy` reuses that tick's
cached settlement instead of settling a second time. The booking gate and the
scheduler gate share one live trafficability authority (`fieldWorkable`), and
observation provenance (`trafficableSourceTick` / `trafficableAsOf`) is derived
from the writer tick rather than the observation clock.

- **What works**: `createFieldConditionsSystem`
  (`src/farmbench/engine/field-conditions.ts`) produces the same-tick state before
  the scheduler; `runTick` drives every tick through the single canonical set and
  rejects divergent/out-of-order assemblies (`src/farmbench/engine/tick.ts`);
  fixed-seed replay is bit-identical (`probe-03`); `probe-01`, `probe-02` and
  `probe-05` all show the consumer reading the fresh producer value.
- **Same-tick proof**: `tests/unit/engine/seam-ordering.test.ts` freezes a field
  with a stale-true flag and asserts the scheduler reads `false` and the
  post-settle soil temperature in that same tick; `probe-02` shows both freeze and
  thaw directions closed; `probe-05` shows the saturated field now pauses with
  0% progress instead of advancing 39.3%.
- **Known documentation limit (F5)**: the committed seed-1 reference year was not
  regenerated; it predates the single `realism_v1` config and carries no ordering
  telemetry. `scripts/check-reference-year.ts` now asserts the ruleset match so
  the drift is reported rather than treated as current evidence. Seam evidence is
  the deterministic regression test and the refreshed single-seed probes.

## Stage matrix

| # | Stage | Status | Key evidence |
|---|---|---|---|
| 1 | [Orientation](01-orientation.md) | Pass | `probe-01`; writer-tick stamp copied in `observe.ts` |
| 2 | [Canonical order](02-canonical-order.md) | Pass | `probe-01` (fieldConditions idx 3 < scheduler idx 4 < agronomy idx 5) |
| 3 | [Tick driver](03-tick-driver.md) | Pass | `probe-01` reorder throws; `facade.ts` |
| 4 | [Producer system](04-producer-system.md) | Pass | `field-conditions.ts`; `agronomy.ts` cache reuse; `probe-02` |
| 5 | [Consumer system](05-consumer-system.md) | Pass | `probe-02`; `scheduler/index.ts` |
| 6 | [Same-tick dependency](06-same-tick-dependency.md) | Pass | `probe-02` both directions; `probe-05`; `seam-ordering.test.ts` |
| 7 | [Determinism replay](07-determinism-replay.md) | Pass | `probe-03` hashes + scheduler sequence match |
| 8 | [Evidence and settlement](08-evidence-and-settlement.md) | Pass (artifact drift documented) | `probe-04`; reference artifact stale, checker guard added |

## Findings at a glance

1. **High — fixed.** `CANONICAL_SYSTEM_ORDER` now runs `fieldConditions` before
   `scheduler`; the scheduler consumes the same tick's `field.trafficable` and
   soil (`probe-01`, `probe-02`, `probe-05`; `tick.ts`, `field-conditions.ts`).
2. **Medium-High — fixed.** `trafficabilityWrittenTick` is persisted by the
   producer and copied to `trafficableSourceTick` / `trafficableAsOf` in
   `buildObservation` (`observe.ts`; `seam-ordering.test.ts`).
3. **Medium — fixed.** Booking and scheduler gates share `fieldWorkable`
   (`tile-drainage.ts`, `registry-work-orders.ts`, `scheduler/index.ts`).
4. **Medium — fixed.** Scheduler resume conditions read soil settled in the
   pre-scheduler `fieldConditions` slot (`seam-ordering.test.ts`).
5. **Medium — documented.** The committed seed-1 reference year is stale
   (`ruleset: "standard"` vs `realism_v1`) and ordering-blind; not regenerated,
   and `scripts/check-reference-year.ts` now asserts the ruleset match.
6. **Low — fixed.** `lat.md/simulation.md#Tick ordering` publishes the
   producer-before-consumer contract and the `fieldConditions` slot.
7. **Low — fixed.** `fieldConditions` writes `trafficable` for every field
   class; the `agronomy` skip branch refreshes it from live soil without the cache
   (`seam-ordering.test.ts` energy-use case).

Full severity-ranked detail, fixes and implementation status:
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
- Regression tests: `tests/unit/engine/seam-ordering.test.ts` (producer-before-consumer seam),
  `tests/unit/engine/tick.test.ts` (pinned canonical order).

## Documentation anchors

- `lat.md/simulation.md#Tick ordering` (line 17) — the seventeen-slot order,
  the producer-before-consumer contract, and the `runTick` /
  `createStandardSystems` / `standardSystemNames` contract.
- `lat.md/simulation.md#Determinism` (line 25) — seed-addressed draws and
  byte-identical replay.
- `lat.md/architecture.md#Rulesets and comparability` (line 43) — fixed system
  set for comparable seasons.
- `lat.md/scheduler.md#Scheduling loop` (line 57) — `createSchedulerSystem` →
  `runScheduler` and its gates.
- `lat.md/weather.md#Work windows` — trafficability thresholds and work-window
  gating (supporting context).
