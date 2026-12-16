# Stage 6 — Canonical alias

Question: does `canonicalToolCode` resolve any advertised alias to the canonical tool name?

## What works

- Tool-name aliases do resolve, but through `src/farmbench/tools/registry.ts#resolveToolName`/`findTool`, which checks `ALIAS_TOOL_BY_NAME` and `ENV_ALIAS_TOOLS` (registry.ts lines 900–935). `availableToolsForState` lists an alias only when its canonical target is admitted.

## What is broken or missing

- `canonicalToolCode` does not do this at all: `src/farmbench/tools/tool-codes.ts#canonicalToolCode` maps an error *code* through `CANONICAL_TOOL_ERROR_CODE_SET`/`LEGACY_TOOL_CODE_ALIASES`, and its only live caller is `src/farmbench/runner/dispatcher.ts` line 714 in the result-code path. The premise that it resolves tool names is incorrect; no defect follows, but an auditor should use `resolveToolName` for name questions (F2).

## Evidence

- Source-verified: `tool-codes.ts` lines 860–890; `dispatcher.ts` line 714; `registry.ts` lines 900–935.
