# Stage 4 — Discovery

Does the agent's `Available tools:` line and native schemas list exactly the callable
tools?

**Yes for registered tools, with a text-budget caveat.**

- `visibleToolNames` (`providers/prompt.ts:324-368`) starts from `availableTools(session)`
  minus placeholders, then orders actionable tools (from alerts, deadlines, notices, herd
  care), expansion tools and the rest, slicing to `MAX_PROMPT_TOOL_NAMES` (200,
  `prompt.ts:212`). The
  resulting line is `Available tools: ...` in `buildDayPrompt` (`prompt.ts:635-639`).
- `providerToolsForSession` (`prompt.ts:1062-1081`) iterates the exported schemas and keeps
  only names in `availableTools(session)`, so native schemas are exactly the callable set
  (minus nothing else).
- `availableTools(session)` (`runner/dispatcher.ts:1632-1659`) is the same set the
  dispatcher admits, cached by state reference and phase.

## Caveats

- **The 200-name cap is a text-only discovery limit.** Native schemas carry the complete
  surface, but a text-only agent (the mode modelled by `PROMPT_TEMPLATE_LINES`) sees only
  the first 200. There is no test asserting that the named information tools
  (`get_info_network`, `scout_field_visit`, `get_observation`) survive the slice; they are
  in the generic tail unless an alert/lever promotes them. The observe group is spread
  first in `orderedTools` (`registry.ts:133-150`) so they are early, but the cap remains an
  untested structural risk.
- **Aliases never appear.** Because the alias names are not in `availableTools`, they are
  filtered from native schemas and absent from the text line, even though
  `exportToolSchemas` publishes them (03-provider-view.md).
- **`ToolEnvelope.availableTools`** carries the same list in every tool result
  (`runner/dispatcher.ts:334`, `722`), giving a text-only agent a second discovery channel.
  It does not include placeholder filtering (latent, none today).

**Runtime not re-probed.**
