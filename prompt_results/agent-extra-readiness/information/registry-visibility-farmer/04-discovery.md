# Stage 4 — Discovery

**Question (section 3.4):** does the agent's `Available tools:` line and native schemas list exactly the callable tools?

## What works (source-verified)

- Both discovery surfaces derive from `src/farmbench/runner/dispatcher.ts#availableTools` (line 1719), which calls `availableToolsForSession` (line 545) and returns `tool.name` strings. It caches by `(state object, session phase, optional state hash)` (lines 1727-1745), so a phase change invalidates the cache and discovery refreshes. Bankruptcy narrows discovery to terminate-safe tools (lines 1720-1725), matching the dispatch bankruptcy gate.
- Native tool schemas: `src/farmbench/providers/prompt.ts#providerToolsForSession` (line 1070-1088) takes `new Set(availableTools(session))` and filters `exportToolSchemas()` to those names, then de-duplicates. Its live caller is `src/farmbench/providers/session.ts#runProviderDay` (line 763, inside the per-phase round loop at line 776). So native schemas list exactly the session-available names.
- Text tool line: `src/farmbench/providers/prompt.ts#buildDayPrompt` emits `Available tools: ${visibleToolNames(...).join(', ')}.` at line 644. `visibleToolNames` (line 321-371) builds its list from `availableTools(session)`, front-loading (a) enabling tools named by severity-ranked alerts/deadlines/notices/herd care, (b) `EXPANSION_TOOL_NAMES` and `src/farmbench/tools/registry.ts#INFORMATION_DOMAIN_TOOL_NAMES` (line 221, used at prompt.ts:358) and profit-opportunity tools, then the tail.
- Consequently both `get_info_network` and `scout_field_visit` survive the text cap and appear in native schemas in every interactive phase where they are admitted. This matches `lat.md/providers.md#Prompt module` ("the text `Available tools:` line lists at most 200 names while native tool schemas carry the complete surface") and `lat.md/providers.md#Agent observability`.

## What is broken or missing

- **Text cap below callable set (F3).** `MAX_PROMPT_TOOL_NAMES = 200` (`prompt.ts:217`) truncates `visibleToolNames` (`.slice(0, maxNames)` at line 370). A static count of `name: '...'` declarations across `registry.ts`, `registry/` and `livestock/` is 517 unique names, so the text line cannot list the full callable set. The two named info tools are protected by front-loading, but "lists exactly the callable tools" is false for a text-only channel.
- **Night advertisement (F1).** In the night phase, `availableTools(session)` still contains non-read-only `'*'` tools such as `scout_field_visit` because `availableToolsForSession` only special-cases `reflection` (dispatcher.ts:548). Both discovery surfaces would therefore advertise it at night even though dispatch rejects it. The standard provider loop masks this because night has zero rounds (`session.ts:596`, `776`) and the evening prompt explicitly says "Night is passive (no tool calls)" (`prompt.ts:639-642`); the mismatch is nonetheless observable via `availableTools()` / `play --tools`.
- `get_observation` itself has **no `Available tools:` line** (F6): its handler at `src/farmbench/tools/registry/observe.ts:316-361` returns `buildObservation(...)` data only; no tool-name list is injected by `dispatcher-transcript.ts` (grep-verified). The prompt's persona reference to "get_observation's Available tools: line" actually points at the provider prompt, not the observation tool.

## How to fix

- For text-only channels, emit a compact secondary index or page the 200-name slice; keep info-domain front-loading. Add a gate that fails when the text slice omits a callable tool.
- Apply the stage-2 fix in `availableToolsForSession` so night discovery excludes non-read-only tools (resolves F1 for all discovery surfaces).
- Either add a bounded `availableTools` field to `get_observation` (injected from `availableTools(session)` in `dispatcher-transcript.ts#observationWithSessionContext`) or correct the persona/docs to point at the provider prompt line.

**Live-caller chain:** `availableTools` (`dispatcher.ts:1719`) ← `prompt.ts#visibleToolNames` (`:328`) ← `prompt.ts#buildDayPrompt` (`:644`) ← `providers/session.ts#runProviderDay` (`:783`); and `availableTools` ← `prompt.ts#providerToolsForSession` (`:1074`) ← `providers/session.ts#runProviderDay` (`:763`). Play surface: `runner/play.ts#playToolNames` (`:125`) ← `cli/commands/play.ts:129-137`.
