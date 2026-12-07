# Stage 3 - Full fidelity

Confirm the full view matches the raw `buildObservation` output exactly.

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| `applyObservability` full | Returns input by reference | `runner/observability.ts:189-190` | source-verified |
| `applyAgentObservability` full | Returns input by reference | `observability.ts:352-353` | source-verified |
| Default level | `full` | `:189`, `:352` | source-verified |
| Metadata added | None at full | short-circuit before any spread | source-verified |

## Trace

- At `full` both functions short-circuit and return the exact same value. There is no field rewrite, no added `observability` marker, and no count change.
- Because they return the same reference, downstream code that compares `data === result.data` in `dispatcher.ts:970` correctly treats a full-fidelity result as unmodified.
- This stage is fully functional.
