# Stage 6 — Canonical alias

Does `canonicalToolCode` resolve any advertised alias to the canonical tool name?

## What works

- `canonicalToolCode` (`src/farmbench/tools/tool-codes.ts:897-902`) returns a canonical **error code**: if the string is in `CANONICAL_TOOL_ERROR_CODE_SET` it returns it, otherwise it maps through `LEGACY_TOOL_CODE_ALIASES`. Its return type is `CanonicalToolErrorCode | string`. **[source-verified]**

## What is broken / missing

- It does **not** map tool names. Tool-name alias resolution is `src/farmbench/runner/perturbation.ts#canonicalToolName:120-133` (strips `_v2`), with advertising via `perturbedToolName:109-117`; argument-key aliases are `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`. The prompt's stage-6 expectation is therefore based on a misattributed symbol. **[source-verified]**

## Fix

Re-document the alias contract: `canonicalToolCode` for result/error codes, `canonicalToolName` for perturbed tool names, `normalizeToolArgKeys` for argument aliases. Optionally add a `canonicalToolNameForAdvertised(name, profile)` wrapper in `tools/tool-codes.ts` if a single alias entry point is desired.
