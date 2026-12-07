# Stage 6 — Round trip

Does an identical tool call at low fidelity mutate exactly the same canonical state as at high fidelity?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| Admission does not depend on fidelity | Guards in `invokeToolCore` (`src/farmbench/runner/dispatcher.ts:997-1283`) read phase/state, not observability | source-verified |
| Handler receives canonical args | `normalizeToolArgKeys` then `validateToolArgs` (`src/farmbench/runner/dispatcher.ts:1272-1273`) | source-verified |
| Fidelity applied after handler result | `src/farmbench/runner/dispatcher.ts:961-967` | source-verified |
| Idempotency key ignores fidelity | `idempotencyKey` hashes tool name, args, phase, round (`:890-908`) | source-verified |

## Trace

- Tool/schema: all mutation tools.
- Registration/availability: `availableToolsForSession` (`src/farmbench/runner/dispatcher.ts:512-529`).
- Handler: real handler; commits replacement state through the dispatcher.
- Engine mutation: identical for identical canonical calls.
- Scheduler/Night caller: not involved in the projection.
- Persisted state/invariants: state commits are fidelity-independent.
- Observation/alert: only the returned read view differs.
- Ledger/NAV: settlement is from state.
- Source symbol: `src/farmbench/runner/dispatcher.ts#invokeToolInternal`.
- Evidence class: source-verified.

## Result

Pass. Because projection is downstream of commit and admission is fidelity-blind, an identical call mutates identical canonical state at every level. Not re-probed at runtime.
