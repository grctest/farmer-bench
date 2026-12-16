# Findings and fixes - seam ordering

**Verdict: GAPS.** Ordering is deterministic and validated, but the canonical
tuple runs the scheduler before agronomy, so the scheduler consumes the previous
tick's trafficability - the exact producer/consumer pair the lens names.
Evidence: source-verified; runtime-probed: none.

## High

### F1 - Consumer (`scheduler`) precedes producer (`agronomy`)

- Evidence: `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` lists
  `'scheduler'` at index 3 and `'agronomy'` at index 4 (tick.ts:26-43);
  `src/farmbench/engine/tick.ts#runTick` executes them in list order
  (tick.ts:102-104) after `validateSystemOrder` (tick.ts:144-162). Live caller:
  `src/farmbench/engine/facade.ts#endPhase` (facade.ts:340-342).
  Consumer read: `src/farmbench/engine/scheduler/index.ts#runScheduler`
  (index.ts:1252-1259). Producer write: `src/farmbench/engine/agronomy.ts`
  (agronomy.ts:1562, `trafficable`).
- Impact: one phase of lag on a settlement-relevant gate; a field turning
  untrafficable (flood/rain) can still be worked this tick, and a drained field
  waits a phase.
- Fix: reorder the tuple so `agronomy` precedes `scheduler`, or document the
  intentional lag and add an assertion test. Reordering changes run hashes and
  requires `Golden-Update: true` plus a CHANGELOG comparability note.

## Medium

### F2 - Observation's trafficability as-of stamp is not the value's write tick

- Evidence: `trafficableSourceTick: clock.ticks` and `trafficableAsOf` are
  stamped at observation build (observe.ts:4438-4439), while the value was
  written by the agronomy slot (agronomy.ts:1562).
- Impact: the agent is told the value is fresh when it is one tick old.
- Fix: persist the write tick beside the value and publish that.

### F3 - Field state carries no trafficability provenance

- Evidence: `FieldState.trafficable` is a boolean
  (`src/farmbench/engine/state/field-state.ts`, field-state.ts:45).
- Fix: add `trafficableSettledTick`/`trafficableReason`.

## Low

### F4 - No ordering-specific regression test or evidence

- Evidence: golden canary is a no-op run (`tests/golden/noop-run.test.ts`),
  reference year reports NAV only (`docs/reference/scripted-year-baseline.json`).
- Fix: add the synthetic agronomy/scheduler visibility test described in stage 7.

## Verified working (not findings)

- The order is fixed, validated and replayable (tick.ts:26-43, 144-162).
- Other pairs (climate before agronomy, markets before finance) are
  producer-before-consumer.
- `trafficOverrideFor` gives an explicit override path (scheduler/index.ts:1255).
