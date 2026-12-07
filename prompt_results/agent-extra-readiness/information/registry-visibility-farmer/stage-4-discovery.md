# Stage 4 — Discovery

Does the agent's `Available tools:` line and native schemas list exactly the callable tools?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| Text line from `availableTools(session)` | `visibleToolNames` `src/farmbench/providers/prompt.ts:322-366` | source-verified |
| Native schemas from the same set | `providerToolsForSession` `src/farmbench/providers/prompt.ts:1057-1076` | source-verified |
| Placeholders filtered from text | `:327-329` | source-verified |
| Text cap 200 with priority ordering | `:365`, `MAX_PROMPT_TOOL_NAMES`; `lat.md/providers.md:61` | source-verified / committed-artifact |
| Native schemas are complete | `lat.md/providers.md:68` | committed-artifact |

## Trace

- Tool/schema: discovery surfaces.
- Registration/availability: `availableTools(session)` (`src/farmbench/runner/dispatcher.ts:1612-1636`).
- Handler: `visibleToolNames`, `providerToolsForSession`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: none.
- Observation/alert: `Available tools:` line; native schema list.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/providers/prompt.ts#visibleToolNames`.
- Evidence class: source-verified for construction; registry size not measured.

## Result

Mostly pass. Both surfaces derive from the same set, but the text line is truncated at 200 names, so a callable tool can be missing from the text line while present in native schemas (F-13-03). Whether `get_info_network`/`scout_field_visit` fall inside the slice in the fixed setup was not re-probed.
