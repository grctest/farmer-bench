# Stage 4 — Discovery

**Question:** does the agent's `Available tools:` line and native schemas list exactly the callable tools?

## What works

- Text discovery (`src/farmbench/providers/prompt.ts#visibleToolNames`) and native schemas (`providerToolsForSession:735-751`) both derive from `availableTools(session)`, same as dispatcher admission (`src/farmbench/runner/dispatcher.ts`). One authority means no advertised-but-uncallable info tool. **[source-verified]**

## What is broken / missing

- **F3 (LOW, residual):** the `Available tools:` line is built in `src/farmbench/providers/prompt.ts:447`; `src/farmbench/tools/registry/observe.ts#get_observation:306-323` returns `buildObservation` + `rumours` and no tool list. A tool-only agent cannot discover `get_info_network` or `scout_field_visit` from observations. **[source-verified]**

## How to fix

- Publish a bounded `availableTools` array in `get_observation` derived from `availableTools(session)`, or document that discovery is prompt/native-schema only.
