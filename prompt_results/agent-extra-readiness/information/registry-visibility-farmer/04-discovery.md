# Stage 4 — Discovery

Does the agent's `Available tools:` line and native schemas list exactly the callable tools?

## What works

- `visibleToolNames` (`src/farmbench/providers/prompt.ts:253-...`) builds the text list from `availableTools(session)` minus `PLACEHOLDER_TOOL_NAMES` (257-259); `providerToolsForSession` (734-754) builds native schemas from the same `availableTools(session)` set. **[source-verified]**
- The dispatcher admits a call only if `availableToolsForSession(session)` contains the name (`src/farmbench/runner/dispatcher.ts:1155-1159`). All three therefore share one availability authority. **[source-verified]**
- `get_info_network` and `scout_field_visit` are in that set in every phase because their declared phase is `'*'`. **[source-verified]**

## What is broken / missing

- The `Available tools:` line is a prompt string (`prompt.ts:447`); `get_observation`'s payload is `buildObservation` plus `rumours` (`src/farmbench/tools/registry/observe.ts:306-323`) and contains no tool list. A tool-only consumer of `get_observation` cannot perform discovery from that payload. **[source-verified]**
- No runtime probe was run (`bun` unavailable), so no observed per-phase listing is claimed. **[environment-verified]**

## Fix

Optionally publish a bounded `availableTools` array in `get_observation` derived from the same `availableTools(session)` set, so discovery is not prompt-only.
