# Stage 4 — Tool payloads

Do tool results and payloads carry the same values at every fidelity level?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| Projection runs after the handler and after state commit | `invokeToolInternal`: `invokeToolCore` at `src/farmbench/runner/dispatcher.ts:961`, projection at `:962-967` | source-verified |
| Only read-only tools are projected | `isReadOnlyTool` gate at `src/farmbench/runner/dispatcher-transcript.ts:70` | source-verified |
| Read data is projected through the level | `applyAgentObservability` at `src/farmbench/runner/dispatcher-transcript.ts:72-80` | source-verified |
| Projection never feeds back into state | The projected value is placed in the envelope and idempotency cache only (`src/farmbench/runner/dispatcher.ts:968-984`) | source-verified |
| Documented contract | `lat.md/providers.md:43` states `applyAgentObservability` is "applied only to reads by the dispatcher — canonical state is never included or mutated" | committed-artifact |

## Trace

- Tool/schema: every read-only tool (`isReadOnlyTool`, `src/farmbench/tools/registry-types.ts:128-131`).
- Registration/availability: `observationWithSessionContext` (`src/farmbench/runner/dispatcher-transcript.ts:63-98`), also used by the scripted runner (`src/farmbench/runner/scripted.ts:1371`).
- Handler: real handler already ran and committed before projection.
- Engine mutation: none during projection.
- Scheduler/Night caller: none.
- Persisted state/invariants: idempotency map stores the projected envelope; canonical state is untouched.
- Observation/alert: at `missing`, generic reads may drop arrays named `alerts`, `deadlines`, etc. (`src/farmbench/runner/observability.ts:292-315`, `:399-407`); `get_observation` uses `applyObservability` instead, which does not drop alerts (`:242-274`).
- Ledger/NAV: envelope NAV is from the session snapshot, not the projection.
- Source symbol: `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext`.
- Evidence class: source-verified.

## Result

Partially passes, by design. Read payloads are intentionally fidelity-projected (documented in `lat.md/providers.md`), so they are not byte-identical across levels; mutation payloads and canonical state are. The two projection paths disagree about what `missing` hides (F-10-04).
