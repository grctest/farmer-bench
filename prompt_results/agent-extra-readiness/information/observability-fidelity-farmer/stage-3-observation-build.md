# Stage 3 — Observation build

Is `buildObservation` derived from canonical state with fidelity applied only at the presentation layer?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| `buildObservation` reads `FarmState` only | `src/farmbench/engine/observe.ts:2500-2517` options; no fidelity field | source-verified |
| Fidelity applied by the caller, not inside | `src/farmbench/providers/prompt.ts:530-533`; `src/farmbench/runner/dispatcher-transcript.ts:91-94` | source-verified |
| Observation metadata is optional presentation data | `src/farmbench/engine/observe.ts:2493-2497` | source-verified |
| Counts are engine-derived | `fieldCount`, `workOrderCount`, `noticeCount` at `src/farmbench/engine/observe.ts:3253-3255` | source-verified |

## Trace

- Tool/schema: `get_observation` and prompt window.
- Registration/availability: `buildObservation` is called from `cachedObservation` in the prompt path and from the dispatcher read path.
- Handler: engine observation builder.
- Engine mutation: none; pure projection of state.
- Scheduler/Night caller: none.
- Persisted state/invariants: none.
- Observation/alert: full engine view before fidelity.
- Ledger/NAV: NAV supplied by the run snapshot, not by fidelity.
- Source symbol: `src/farmbench/engine/observe.ts#buildObservation`.
- Evidence class: source-verified.

## Result

Pass. Fidelity is a post-build presentation transform; `buildObservation` never sees the level.
