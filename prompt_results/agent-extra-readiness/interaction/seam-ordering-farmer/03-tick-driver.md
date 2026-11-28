# Stage 3 — Tick driver

**Status: WORKS.** `runTick` is the single live tick driver and honors the supplied order
on every phase. *Evidence: source-verified.*

`src/farmbench/engine/tick.ts#runTick` (80-106) advances the clock first, stores the
pre-advance clock as `completedClock` (91-94), iterates `systems` verbatim (99-101), and
checks invariants by default (102-104). `validateSystemOrder` (130-148) rejects unknown,
duplicate or out-of-order systems before any runs. Live caller chain:
`tools/registry/clock.ts#end_phase` → `runner/phase-advance.ts` →
`engine/facade.ts#endPhase:317` → `runTick`. `assertSameSystemSet` (113-127) is called
at 87-89 when the caller supplies `expected`. No alternate order exists. *source-verified.*

Conclusion: the driver is genuinely live and ordered; the defect is the *content* of the
order (stage 5), not the driver.
