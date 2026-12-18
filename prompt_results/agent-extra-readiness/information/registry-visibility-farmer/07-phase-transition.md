# Stage 7 — Phase transition

**Question (section 3.7):** when the phase opens, does the tool become both listed and callable without a stale lock?

## What works (source-verified)

- Discovery cache is keyed by `(state object, session phase, optional state hash)` in `src/farmbench/runner/dispatcher.ts#availableTools` (lines 1727-1745). A phase change changes `sessionPhase(session)`, invalidating the cache, so the newly opened phase's tool list is recomputed from `availableToolsForState(state, newPhase)`.
- Phase advance (`dispatcher.ts:818-827`) resets `roundsUsed`, `reflectionRoundsUsed`, and clears `failureCounts`, `lockedCalls`, `idempotency`, and `callIdFingerprints`. Other clear sites (`:1504-1505`, `:1660-1661`, `:1687-1688`) cover related transitions. So a 3-strike `LIMIT_REACHED` lock from a prior phase (which advertises `lockedUntilPhase: 'next phase'`, line 1159) does not persist into the new phase. This matches `lat.md/runner-internals.md#Guards, limits, and validation` and `lat.md/tools.md#Observations` ("Phase-lock rejections report `lockedUntilPhase`").
- Reflection is a dispatcher-level window: `availableToolsForSession` filters to `memory` domain, `end_day`, `reflect`, plus `isReadOnlyTool` tools (dispatcher.ts:548-561). `get_info_network` is read-only and remains listed/callable in reflection; `scout_field_visit` is neither listed nor callable there (consistent).
- `src/farmbench/providers/session.ts#runProviderDay` queues `remainingPhases` (line 745) and iterates morning→afternoon→evening→night; the round loop (line 776) uses `PHASE_WINDOWS[phase].maxRounds`, so interactive phases open with their own budgets and reflection is queued after the day advances (lines 742-749).

## What is broken or missing

- The night entry into the phase queue is a zero-round window, so "when the phase opens" does not actually expose or invoke tools there; the tool list is still computed from `availableToolsForState(state, 'night')` and still contains non-read-only `'*'` mutations. This is the same F1 seam viewed over time: the declared/cached list is stable across the transition, but the callable set changes at night without the list changing.
- No new lock/staleness defect was found: locks and caches are cleared on phase change.

## How to fix

- The stage-2 `availableToolsForSession` fix automatically makes the transition consistent: when the night phase opens, the advertised set shrinks to read-only/terminal tools at the same moment `invokeToolCore` stops admitting mutations.

**Live-caller chain:** `availableTools` cache (`dispatcher.ts:1719`, key at `:1727-1745`) ← `prompt.ts#visibleToolNames` (`:328`) / `prompt.ts#providerToolsForSession` (`:1074`) ← `session.ts#runProviderDay` (`:763, 783`); phase-advance clears at `dispatcher.ts:818-827`; lock creation at `dispatcher.ts:1152, 1330, 1703`.
