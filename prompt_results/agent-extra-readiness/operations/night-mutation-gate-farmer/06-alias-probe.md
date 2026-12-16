# Stage 6 — Alias probe

Question: can a mutation slip through under an aliased tool name or argument variant?

## What works

- **source-verified** `tools/registry.ts#findTool` resolves `ALIAS_TOOL_BY_NAME.get(name) ?? TOOL_BY_NAME.get(resolveToolName(name))`
  (registry.ts:952-956), so an alias yields the canonical `ToolDefinition` before any gate.
- **source-verified** `invokeToolInternal` resolves the tool once (dispatcher.ts:1147) and the
  Night check uses that resolved `tool` plus `isReadOnlyTool(tool)`; an alias cannot present a
  different read-only flag than its canonical tool.
- **source-verified** argument aliases are normalized (`normalizeToolArgKeys`) before validation
  (dispatcher.ts:1361), and `dry_run` is read from the normalized record, so `dryRun` style
  variants cannot bypass the dry-run validation.
- **source-verified** `isAgentAdmitted` rejects placeholders and non-agent-safe tools even when
  the name is guessed (dispatcher.ts:1147-1177).

## Gaps

None found: alias resolution happens before the gate rather than after it.

## Fix

None.
