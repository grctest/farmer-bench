# Stage 7 — Phase transition

When the phase opens, does the tool become both listed and callable without a stale lock?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| `'*'` tools are in every phase index | `src/farmbench/tools/registry.ts:716-732`; `lat.md/tools.md:15` | source-verified |
| Phase gate normalizes codes | `isToolAvailableInPhase` `src/farmbench/tools/registry-types.ts:152-163` | source-verified |
| Discovery and admission share the phase resolver | `src/farmbench/runner/dispatcher.ts:512-529`, `:1208-1237` | source-verified |
| Three-strike lock clears next phase | `lockedUntilPhase: 'next phase'` `src/farmbench/runner/dispatcher.ts:1064-1074`, `:1240-1252` | source-verified |
| Reflection narrows to read-only | `src/farmbench/runner/dispatcher.ts:515-528` | source-verified |

## Trace

- Tool/schema: phase gating.
- Registration/availability: `toolsForPhase`, `availableToolsForSession`.
- Handler: none.
- Engine mutation: none.
- Scheduler/Night caller: `end_phase`/`advance_one_day` transitions the clock.
- Persisted state/invariants: failure counts and locked calls are per-phase.
- Observation/alert: `lockedUntilPhase` is reported in the rejection.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase`.
- Evidence class: source-verified.

## Result

Pass for the information tools. Because they are `'*'`, no phase transition can leave them stale-locked, and reflection admits `get_info_network` (read-only) while excluding the paid `scout_field_visit` consistently in both discovery and admission.
