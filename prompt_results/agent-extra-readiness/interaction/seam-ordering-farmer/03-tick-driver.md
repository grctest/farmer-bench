# Stage 3 — Tick driver

Persona step: confirm the tick driver honours the canonical order on every phase.

## Source-verified live caller chain

`src/farmbench/engine/tick.ts#runTick` (80–106):
1. optional `assertSameSystemSet(systems, expected)` (87–89),
2. `validateSystemOrder(systems)` (90),
3. advances the clock first via `advancePhase(state.clock)` (95–98),
4. executes `for (const system of systems) current = system.run(current, systemContext)` (99–101),
5. optionally `assertStateInvariants(current)` (102–104).

`systemContext.completedClock` is the *pre-advance* clock (91–94), so systems price the phase that just closed. The loop uses array insertion order — there is no sorting by name at run time.

Live caller chain: `src/farmbench/runner/phase-advance.ts:105` calls `endPhase(run, session.systems, session.expectedSystems)` → `src/farmbench/engine/facade.ts#endPhase` (268–324) resolves the cached/default system set and calls `runTick(...)` at line 317 → tick loop above. Other callers are in `src/farmbench/validity/nightly-harness.ts:185-186` and `src/farmbench/validity/performance.ts:164`. The dispatcher's `end_phase` tool (`src/farmbench/tools/registry/clock.ts`) reaches the same `advanceSessionPhase` path.

## What works / what is broken

- **Works**: `runTick` is the single choke point; `validateSystemOrder` is unconditional; `assertSameSystemSet` is invoked whenever a caller supplies `expected` (the facade does, via `standardSystemNames(defaultOptions)` at facade.ts:300–302, when systems are default).
- **Broken**: "honors the canonical order" is true, but the canonical order itself places the consumer before the producer (stage 2). There is no per-phase reordering: morning, afternoon, evening and night all run scheduler then agronomy.
- **Fix**: none needed in `runTick` itself; the seam is in the order/definition (stage 2) and the consumer read (stage 5). Optionally log the resolved order via `sessionOperatorTelemetry` so a future silent reorder is observable.
