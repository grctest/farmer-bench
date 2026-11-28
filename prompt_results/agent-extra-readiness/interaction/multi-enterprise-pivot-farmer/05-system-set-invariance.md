# Stage 5 — System-set invariance

**Status: PARTIAL.** Structurally invariant, but the equality check is caller-dependent.
*Evidence: source-verified.*

`src/farmbench/engine/tick.ts#assertSameSystemSet` (113-127) compares exact name sets and
is invoked only when `expected !== undefined` (`runTick:87-89`).
`src/farmbench/engine/facade.ts#endPhase` resolves `resolvedExpected` to
`standardSystemNames(defaultOptions)` only when `systems === undefined` (300-302). A caller
that supplies explicit systems still gets order validation (`validateSystemOrder`) but no
set-equality check — so a pivot-driven divergent set would not throw on that path.
`createStandardSystems` never reads active domains (systems.ts:165+), so the standard
session cannot change its system set. Live chain:
`phase-advance.ts` → `facade.ts#endPhase:317` → `runTick`. *source-verified.*

**Fix:** compute `standardSystemNames(defaultOptions)` unconditionally in `endPhase` and
pass it as `expected` by default even with explicit `systems`; keep an explicit opt-out
sentinel for callers that intentionally run a reduced set.
