# Findings and fixes

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime "not re-probed"; all findings source-verified.

## F-13-01 (Medium, source-verified) — `providerVisibleTools` is not on the provider path

- File/symbol: `src/farmbench/tools/registry.ts#providerVisibleTools` (`:773-780`); doc claim `lat.md/tools.md:7`.
- Why: the doc says placeholders are hidden from providers via `providerVisibleTools`, but its only live callers are validity/security evidence (`src/farmbench/validity/production-verifiers.ts:83`, `src/farmbench/validity/evidence.ts:444`, `src/farmbench/validity/capabilities.ts:245`). Providers actually receive `exportToolSchemas()` filtered by `availableTools(session)` in `providerToolsForSession` (`src/farmbench/providers/prompt.ts:1057-1076`). The behavior is currently equivalent (no placeholders exist), but the documented seam is not the live one, so a future change to `providerVisibleTools` would not affect providers.
- Exact fix: have `providerToolsForSession` intersect with `providerVisibleTools()` (or a shared `providerToolNames()`), or correct `lat.md/tools.md` to name `exportToolSchemas`.
- Regression: positive — adding a placeholder removes it from both native schemas and the text list. Negative — a real info tool remains visible and callable.

## F-13-02 (Low, source-verified) — `canonicalToolCode` is a result-code normalizer, not a tool-name resolver

- File/symbol: `src/farmbench/tools/tool-codes.ts#canonicalToolCode` (`:898-903`), called at `src/farmbench/runner/dispatcher.ts:683`.
- Why: the audit lens expects it to map advertised tool-name aliases to canonical names. It maps handler *result codes* through `LEGACY_TOOL_CODE_ALIASES`. Tool-name aliases are owned by `findTool` (`src/farmbench/tools/registry.ts:694-699`) and enabling-tool aliases by `src/farmbench/engine/enabling-tool-aliases.ts`. This is a documentation/architecture mis-citation, not a functional bug.
- Exact fix: update the design docs and prompt references to name `findTool` for tool-name resolution and `canonicalToolCode` for result codes.
- Regression: positive — a legacy tool result code still normalizes; a consultation tool alias still resolves through `findTool`. Negative — no alias is resolved twice.

## F-13-03 (Low, source-verified) — text discovery line is capped at 200 names

- File/symbol: `src/farmbench/providers/prompt.ts#visibleToolNames` (`:322-366`, slice at `:365`).
- Why: native schemas carry the complete surface, but the `Available tools:` text line is priority-sorted and truncated at `MAX_PROMPT_TOOL_NAMES` (200). With a large registry an info tool can be callable and present in native schemas yet absent from the text line, which is the "callable-but-undiscoverable" failure for text-only callers. Registry size and placement of `get_info_network`/`scout_field_visit` were not measured.
- Exact fix: always include the `get_*` information tools (or all read-only discovery tools) in the priority slice before the generic tail.
- Regression: positive — a callable info tool is always present in the text line. Negative — the line never exceeds the cap.

## F-13-04 (Low, source-verified) — placeholder tools are excluded from discovery but not from admission

- File/symbol: `src/farmbench/runner/dispatcher.ts#availableToolsForSession` (`:512-529`) feeding admission (`:1208-1237`); discovery filters placeholders at `src/farmbench/providers/prompt.ts:327-329` and `src/farmbench/tools/registry.ts:843-859`.
- Why: admission accepts any tool in `availableToolsForSession`, which does not filter `PLACEHOLDER_TOOL_NAMES`; discovery does. Today `PLACEHOLDER_TOOL_NAMES` is empty (no `placeholder: true` entries), so there is no live defect, but adding a placeholder would create a callable-but-undiscoverable tool.
- Exact fix: filter `PLACEHOLDER_TOOL_NAMES` in `availableToolsForSession` (or at the admission check) so the callable set equals the advertised set.
- Regression: positive — a newly added placeholder is neither advertised nor invocable by a provider. Negative — operator/test access can still use the registry directly.
