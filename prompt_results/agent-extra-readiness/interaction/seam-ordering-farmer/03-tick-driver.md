# 03 — Tick driver

**Stage:** trace `runTick`; does it actually execute systems in that canonical
order on every phase?

**Status:** Partial — the driver runs every phase through the single canonical
order and rejects out-of-order sets, but the order it enforces is the inverted
one.

## Source trace

- `src/farmbench/engine/tick.ts:83` — `runTick(state, systems, context, expected, options)`.
  `validateSystemOrder` (`:148`) rejects unknown, duplicate or out-of-order
  systems (by index in `CANONICAL_SYSTEM_ORDER`); `assertSameSystemSet`
  (`:127`) rejects missing/extra systems when `expected` is supplied.
- Live caller chain:
  - `end_phase` tool (`src/farmbench/tools/registry/clock.ts:15`)
  - `invokeTool` → `invokeToolInternal` → `invokeToolDispatch` → `invokeToolCore`
    (`src/farmbench/runner/dispatcher.ts:969`, `:1000`, `:1085`, `:1722`)
  - `advanceInteractivePhase` → `advanceSessionPhase`
    (`src/farmbench/runner/phase-advance.ts:238`, `:116`)
  - `endPhase` (`src/farmbench/engine/facade.ts:300`, `runTick` call at `:344`)
  - `runTick` → each `TickSystem.run` in order.
- `endPhase` passes `session.systems` and `session.expectedSystems`
  (`dispatcher.ts:480` builds `expectedSystems` from `standardSystemNames`), so
  every dispatched phase tick asserts the full expected set.
- Only live `runTick` caller in `src/`: `facade.ts:344` (`rg "runTick\(" src`).
- Validation cadence: `endPhase` runs the full invariant hub only on Night close
  (or `validateAlways`), but `runTick` always runs the summary tier
  (`tick.ts:107+`).

## What the probe showed

`probes/probe-01-orientation-canonical-order.seed1.out`:

- `assembledOrder` from `createStandardSystems` is a valid canonical subsequence
  (`matchesCanonicalSubsequence: true`) and is the exact set the facade
  dispatches.
- `producerFirstReorderAttempt.runTickError` =
  `"tick systems must follow canonical order; scheduler is out of order"` — the
  driver refuses the corrected order.
- `afterOneDispatchedEndPhase` shows a real `end_phase` advancing the clock from
  `0:1:morning` to `0:1:afternoon` (`tick: 1`) and the observation tick moving to 1.

## What works

- One choke point; no alternate assembly can slip a different order through
  (`validateSystemOrder`), and a dropped/added system throws
  (`assertSameSystemSet`).
- Every phase (morning/afternoon/evening/night) is driven through the same
  `runTick`.

## What is broken for an AI agent

The driver enforces `scheduler → agronomy`. Because `validateSystemOrder`
rejects any other arrangement, the producer-before-consumer invariant cannot be
expressed through the live tick driver at all; the current assembly is not just
"one possible order" — it is the only one allowed.

## Fix

With the producer split described in
[02-canonical-order.md](02-canonical-order.md), keep `runTick` unchanged
(single choke point + `expected` set) and add the pre-scheduler producer slot to
both `CANONICAL_SYSTEM_ORDER` and `standardSystemNames`/`createStandardSystems`.
Add a regression test that the new slot precedes `scheduler` and that
`runTick` still rejects an assembly that places the consumer first.

