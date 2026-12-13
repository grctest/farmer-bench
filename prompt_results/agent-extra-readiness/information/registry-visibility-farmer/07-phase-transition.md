# Stage 7 — Phase transition

When the phase opens, does the tool become both listed and callable without a stale lock?

**Yes for registered tools.**

- Tool names are cached per session by `(state reference, phase)` with an optional hash
  verification (`runner/dispatcher.ts:1632-1659`). A phase change alters `sessionPhase`, so
  the cache misses and the set is recomputed from the new phase.
- The three-strike failure lock is cleared on phase advance (`failureCounts.clear()`,
  `lockedCalls.clear()` in `closePhaseAtRoundLimit`, `dispatcher.ts:803-805`), matching the
  `lockedUntilPhase: 'next phase'` payload (`dispatcher.ts:1070-1088`).
- `end_phase` advances the clock through `advanceInteractivePhase`; `session.run` is
  replaced with the transitioned run (`dispatcher.ts:792-798`), so state-reference caches
  are invalidated.
- Reflection is a dispatcher window, not a registry phase: `availableToolsForSession`
  filters to memory, `end_day`, `reflect` and read-only tools
  (`dispatcher.ts:523-540`), and the prompt/schema views use the same set.

## Residual risks

- The cache relies on immutable state replacement. If any handler ever mutated
  `session.run.state` in place, a stale tool list could outlive a state change; the engine
  design forbids this but the cache has no deep check unless
  `isCacheVerificationEnabled()` is on (`dispatcher.ts:1637-1645`).
- No test asserts the phase-transition property for information tools specifically (e.g.
  evening-only tools appear and are admitted at evening and not before). The registry's
  phase table is the single authority, so the risk is regression, not a current defect.

**Runtime not re-probed.**
