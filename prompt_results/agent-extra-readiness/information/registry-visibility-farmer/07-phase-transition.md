# Stage 7 — Phase transition

When the phase opens, does the tool become both listed and callable without a stale lock?

## What works

- Availability is recomputed per call: `availableToolsForSession` (`src/farmbench/runner/dispatcher.ts:491-508`) calls `availableToolsForState(state, sessionPhase(session))`, and `visibleToolNames`/`providerToolsForSession` call `availableTools(session)` which caches by phase in `session.toolNameCache` (`dispatcher.ts:1580-1586`). No stale placeholder lock exists for phase-gated tools. **[source-verified]**
- For `'*'` tools like the two info tools, every phase is already open, so there is no transition to miss. **[source-verified]**
- `PHASE_NOT_ALLOWED` rejections carry `lockedUntilPhase` and `enablingTool: 'advance_one_day'` (`dispatcher.ts:1000-1010`) for genuinely phase-gated tools. **[source-verified]**

## What is broken / missing

- The `toolNameCache` is keyed on session phase; if phase changes without invalidating the cache, a stale list is possible. Direct inspection shows the cache is stored on the session, but the invalidation site was not verified here — record as a latent risk, not an observed defect. **[source-verified partial]**

## Fix

Add an assertion test that advances a session through all four phases and compares advertised names to `availableToolsForState` at each step.
