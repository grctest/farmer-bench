# Stage 7 — Phase transition

Question: when the phase opens, does the tool become both listed and callable without a stale lock?

## What works

- The tool-name cache key includes the phase (`session.toolNameCache = { state, phase, names }`), so a phase change invalidates the list even when state is unchanged (source-verified, dispatcher lines 1730–1746).
- Phase is derived by `sessionPhase` and passed consistently to `availableToolsForState` and to `invokeToolCore`'s `isToolAvailableInPhase` check.

## What is broken or missing

- The reverse direction is the defect: when the phase *closes* into night, the list keeps non-read-only `'*'` tools (`get_advice`, `attend_event`, `scout_field_visit`) while dispatch refuses them (F1). Fix by applying `isInteractivePhase(clockPhase)` in `availableToolsForSession`, exactly as `invokeToolCore` does, so the list and the gate agree on both edges.

## Evidence

- Source-verified: `dispatcher.ts` lines 540–565, 1178–1262, 1719–1747.
