# Stage 6 — Canonical alias

Does `canonicalToolCode` resolve any advertised alias to the canonical tool name?

**No - and it is not supposed to.** `canonicalToolCode(code: string)` normalizes *result
codes*, not tool names: it returns canonical error codes and maps legacy aliases such as
`UNKNOWN_TOOL → NOT_FOUND`, `INSUFFICIENT_FUNDS → INSUFFICIENT_CASH`
(`tools/tool-codes.ts:895-905`, `LEGACY_TOOL_CODE_ALIASES`). Its live caller is the
dispatcher envelope seam (`runner/dispatcher.ts:78`, `694`). The prompt's premise that it
resolves tool names is incorrect; the audit records this as a documentation/expectation
defect rather than a code bug.

## Actual tool-name alias authorities (three, not one)

1. `findTool` (`tools/registry.ts:900-906`) applies `CONSULTATION_TOOL_ALIASES`
   (`request_consultation → manage_consultation`, `registry/consultation.ts:30-32`) and
   `ENV_ALIAS_TOOLS` (six names, `registry.ts:863-870`).
2. `ENABLING_TOOL_NAME_ALIASES` maps legacy hint names for alerts/notices
   (`engine/enabling-tool-aliases.ts`, re-exported at `registry.ts:908`), applied by
   `engine/observe-alerts.ts#resolveEnablingTool`.
3. `canonicalToolName` strips the perturbation suffix for renamed calls
   (`runner/perturbation.ts:132-141`).

## Defect

The alias sets are not in `TOOL_REGISTRY`, so authority (1) resolves a name that the
dispatcher then refuses. The provider schema export includes them, but the provider view
filters them out. A single canonicalization function used by registry, discovery, hints and
perturbation would remove the inconsistency; today an "advertised alias" is callable in
`findTool` only.

**Runtime not re-probed.**
