# Stage 3 - Tick driver

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/tick.ts#runTick` (tick.ts:83-120) advances the clock once
  (tick.ts:98-101), then iterates the supplied systems in the order given
  (tick.ts:102-104), and never sorts them itself.
- `validateSystemOrder` (tick.ts:144-162) rejects unknown, duplicate or
  out-of-order names against `CANONICAL_SYSTEM_ORDER`, so a caller cannot pass a
  different order silently.
- `assertSameSystemSet` (tick.ts:90-92, 127-141) rejects missing/extra systems
  when `expected` is supplied.
- Live caller: `src/farmbench/engine/facade.ts#endPhase` (facade.ts:340-342)
  passes the assembled systems and the expected names.

## What is broken or missing

- `runTick` passes `completedClock` (the pre-advance clock) to every system
  (tick.ts:94-97), so systems price the phase that just closed - correct - but
  this also means agronomy's writes for that completed phase land *after* the
  scheduler already dispatched under the old value.
- The order check validates against the list, so fixing the order requires editing the list (stage 2), not the caller.

## Fix

- If the stale-read is judged a bug, reorder the tuple; otherwise document the two-clock convention (`completedClock` for pricing, post-write for dispatch) in `TickSystemContext`.
