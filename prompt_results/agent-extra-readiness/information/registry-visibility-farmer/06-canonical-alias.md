# Stage 6 — Canonical alias

**Question:** does `canonicalToolCode` resolve any advertised alias to the canonical tool name?

## What works

- Tool-name aliases are actually resolved by `src/farmbench/runner/perturbation.ts#canonicalToolName`, and argument aliases by `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`. Both are live (`lat.md/tool-domains.md#Argument normalization`). **[source-verified]**

## What is broken / missing

- **F1 (MEDIUM, residual):** `src/farmbench/tools/tool-codes.ts#canonicalToolCode:897-902` does not resolve tool-name aliases; it maps legacy result/error codes (`LEGACY_TOOL_CODE_ALIASES`) to `CanonicalToolErrorCode`. The prompt/doc naming is misattributed — the named contract is not what the function does. **[source-verified]**

## How to fix

- Re-document the three alias authorities explicitly (`canonicalToolCode` for result codes, `canonicalToolName` for names, `normalizeToolArgKeys` for arguments); optionally add a single `canonicalToolNameForAdvertised(name, profile)` wrapper.
