# Stage 6 — Canonical alias

**Question (section 3.6):** does `canonicalToolCode` resolve any advertised alias to the canonical tool name?

## What works (source-verified)

- Tool-name alias resolution is live and correct in the discovery/dispatch path, just under a different name:
  - `src/farmbench/tools/registry.ts#TOOL_NAME_ALIASES` (line 936) merges `ENV_TOOL_NAME_ALIASES` (`input-schema-fallbacks.ts:16`, e.g. `get_field_weather -> get_field_microclimate`) and `CONSULTATION_TOOL_ALIASES` (`registry/consultation.ts:32`).
  - `src/farmbench/tools/registry.ts#resolveToolName` (line 943) maps an alias to its canonical name; `findTool` (line 1002) checks `ALIAS_TOOL_BY_NAME` then `TOOL_BY_NAME.get(resolveToolName(name))`.
  - `findTool` is the live dispatch resolver: `invokeToolCore` calls `findTool(name)` at `dispatcher.ts:1146`. `availableToolsForState` re-appends alias entries only when their canonical target was admitted (registry.ts:1082-1086), and `providerToolsForSession` uses `exportToolSchemas()` which is projected from `providerVisibleTools()` (aliases included, registry.ts:969/1171). So an advertised alias maps to a callable canonical tool.
- Neither `get_info_network` nor `scout_field_visit` has an alias in the two tables, so no name-normalization gap affects them.

## What is broken or missing

- **`canonicalToolCode` is not a name resolver (F2).** `src/farmbench/tools/tool-codes.ts#canonicalToolCode` (line 980) maps legacy *result-code* strings via `LEGACY_TOOL_CODE_ALIASES` into canonical error families; unlisted strings pass through. Its only live caller is `src/farmbench/runner/dispatcher.ts#envelope` (line 714), where it feeds `toolStatusForCode` and `requireToolResultCode`. It never touches tool names. The prompt's step-6 expectation ("does canonicalToolCode resolve any advertised alias to the canonical tool name?") is therefore aimed at the wrong helper. This is a documentation/naming defect, not a functional one; `lat.md/tool-domains.md#Result codes` and `lat.md/error-model.md#Tool result codes` correctly describe canonicalToolCode as a code normalizer and note it is "opt-in only".

## How to fix

- No code change is required for alias dispatch. Document in the audit/persona that tool-name aliases resolve via `resolveToolName`/`findTool`, not `canonicalToolCode`; optionally rename `canonicalToolCode` to `canonicalToolResultCode` (with a barrel alias) to prevent recurring confusion.

**Live-caller chain:** `canonicalToolCode` (`tool-codes.ts:980`) ← sole caller `dispatcher.ts#envelope` (`:707`, call `:714`) ← called from `invokeToolCore` result assembly (`:1698-1712`). Name path: `resolveToolName` (`registry.ts:943`) ← `findTool` (`:1002`) ← `invokeToolCore` (`:1146`) and `availableToolsForState` alias filter (`:1085`).
