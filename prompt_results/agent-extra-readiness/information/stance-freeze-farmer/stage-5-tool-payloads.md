# Stage 5 — Tool payloads

Are tool results byte-identical across stances for the same seed and actions?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| Stance is not read by the dispatcher | no `stance` reference in `src/farmbench/runner/dispatcher.ts` invoke path (grep) | source-verified |
| Stance not in tool args or envelopes | `ToolEnvelope` construction at `src/farmbench/runner/dispatcher.ts:968-984` has no stance input | source-verified |
| Stance only rendered in prompt | `src/farmbench/providers/prompt.ts:557`, `:654` | source-verified |
| `runPersona` never applies stance | `src/farmbench/runner/personas.ts:767-770`, `:798` | source-verified |

## Trace

- Tool/schema: all tools.
- Registration/availability: `availableToolsForSession` (`src/farmbench/runner/dispatcher.ts:512-529`) is stance-blind.
- Handler: stance-blind.
- Engine mutation: stance-blind.
- Scheduler/Night caller: stance-blind.
- Persisted state/invariants: stance-blind.
- Observation/alert: stance line is prompt text only; it is not part of any tool payload.
- Ledger/NAV: stance-blind.
- Source symbol: `src/farmbench/runner/dispatcher.ts#invokeTool`.
- Evidence class: source-verified.

## Result

Pass, but vacuously in the persona harness: because stance is never applied, payloads cannot differ. In the provider path the label is prompt text only, so payloads still cannot differ. Not re-probed.
