# Tick-set assertion

## Scope

Trace `assertSameSystemSet`; does a fixed-seed run before and after activation use the identical
system set?

## What the code does

- `src/farmbench/engine/tick.ts#runTick` calls `assertSameSystemSet(systems, expected)` when
  `expected` is supplied (line 91), then always validates canonical order via
  `validateSystemOrder` (rejects unknown, duplicate, out-of-order systems).
- `assertSameSystemSet` (`tick.ts:132`) compares system names by set membership and throws
  `TypeError` listing missing/extra names (no subsets, no extras).
- Live caller chain for the dispatcher:
  `dispatcher.ts` session stores `expectedSystems: standardSystemNames(systemOptions)` (line 480)
  → `advanceInteractivePhase` (`runner/phase-advance.ts:116`) calls
  `endPhase(run, session.systems, session.expectedSystems)`
  → `facade.ts#endPhase` `runTick(..., resolvedExpected, ...)` → `assertSameSystemSet`.
- When `endPhase` is called with no custom systems, `resolvedExpected` falls back to
  `standardSystemNames(defaultOptions)` (`facade.ts:330`).
- `scripts/bench/tick-bench.ts:245-246` also passes `expected`.

Note: if a caller passes custom `systems` without `expected`, the exact-set assertion is skipped
(the order check still runs). The production facade/dispatcher paths always supply `expected`.

## Probe (seed `"1"`)

- `assertSameSystemSet(createStandardSystems(...).slice(1), names)` threw (probe B).
- `runTick(base, systems, { seed: "1" }, names)` and the grown-state equivalent both ticked
  to 1 without throwing (probe B).
- Through the dispatcher, `session.systems` and `session.expectedSystems` were byte-equal before
  and after activation; two `end_phase` calls returned `OK`.
- Existing `tests/unit/engine/tick-completeness.test.ts` passes 7/7, including
  "assertSameSystemSet rejects missing and extra systems" and "facade endPhase asserts the exact
  default assembly".

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1) + test pass
- Outcome: **works** — exact-set assertion is live on the dispatcher tick path.

