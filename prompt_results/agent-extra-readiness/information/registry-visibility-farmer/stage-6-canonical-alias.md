# Stage 6 — Canonical alias

Does `canonicalToolCode` resolve any advertised alias to the canonical tool name?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| `canonicalToolCode` maps *result codes* | `src/farmbench/tools/tool-codes.ts:898-903` | source-verified |
| Its live caller normalizes a handler code | `src/farmbench/runner/dispatcher.ts:683` | source-verified |
| Tool-name aliases are resolved by `findTool` | `src/farmbench/tools/registry.ts:694-699` (`CONSULTATION_TOOL_ALIASES`, `ENV_ALIAS_TOOLS`) | source-verified |
| Enabling-tool name aliases | `src/farmbench/engine/enabling-tool-aliases.ts#ENABLING_TOOL_NAME_ALIASES` | source-verified |

## Trace

- Tool/schema: tool-name resolution vs result-code normalization.
- Registration/availability: `findTool` on the dispatch path (`dispatcher.ts:1059`).
- Handler: `canonicalToolCode`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: none.
- Observation/alert: notices use enabling-tool aliases, not this function.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/tools/tool-codes.ts#canonicalToolCode`.
- Evidence class: source-verified.

## Result

Not applicable as posed. `canonicalToolCode` is not a tool-name resolver; the canonical tool-name owner is `findTool`. See F-13-02.
