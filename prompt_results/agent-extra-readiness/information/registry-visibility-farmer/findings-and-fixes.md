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

## New findings (enhancement pass)

### NEW-01 (High, source-verified) — the declared tool allowlist omits every alias that `exportToolSchemas` exposes, so the V9 boundary can never be clean

- File/symbol: `src/farmbench/tools/registry.ts#providerVisibleTools` (`:778-780`, delegating to `#nonPlaceholderTools` `:774-776`) versus `#exportToolSchemas` (`:844-859`, which appends `consultationAliasToolEntries` and `ENV_ALIAS_TOOLS`); `ENV_TOOL_NAME_ALIASES` (`src/farmbench/tools/input-schema-fallbacks.ts:15-22`); `src/farmbench/validity/capabilities.ts#measureToolBoundary` (`:283-296`) and `#capabilityEnforcementReport` (`:305-343`); live callers `src/farmbench/validity/production-verifiers.ts:82-89` and `src/farmbench/validity/capabilities.ts:244-247`; `src/farmbench/validity/gates.ts#evaluateSecurity` (`:930-952`), with V9 mandatory (`:287-298`).
- Why: `providerVisibleTools()` is `TOOL_REGISTRY` minus placeholders, and `TOOL_REGISTRY` never contains the alias entries (`orderedTools` at `registry.ts:129-209`; `consultationAliasToolEntries` is defined at `tools/registry/consultation.ts:379-396` and spread only into `exportToolSchemas`). `exportToolSchemas()` therefore exposes seven names the declared list lacks: `request_consultation` plus the six env aliases (`get_field_weather`, `get_planting_thermal_advice`, `get_rain_exposure`, `pause_spray`, `resume_spray`, `set_field_layout`). `measureToolBoundary` reports `declaredToolsOnly=false` whenever the sets differ, and `evaluateSecurity` requires it to be exactly `true`; because V9 is mandatory, the release gate cannot pass on this path. The alias set is equally contradictory on the provider path: `providerToolsForSession` filters `exportToolSchemas()` by `availableTools(session)` (`providers/prompt.ts:1061-1068`), which holds registry names only, so no alias schema is ever offered, while `findTool` still resolves alias names to canonical tools (`registry.ts:694-699`) - making the alias entries' own `invoke` (`tools/registry/consultation.ts:388-393`) unreachable and letting `request_consultation` be simultaneously "exposed" for the security measurement and "not offered" to providers.
- Exact fix: choose one surface and make both lists agree. If aliases are provider-visible, add them to the declared allowlist (e.g. `providerVisibleTools()` = non-placeholder registry tools plus `consultationAliasToolEntries` and `ENV_ALIAS_TOOLS`) and expose them consistently through `availableTools`/`providerToolsForSession`; if they are not visible, stop appending them to `exportToolSchemas` and keep aliases reachable only through `findTool`. Add a unit assertion that `measureToolBoundary({declaredTools: providerVisibleTools().map(t => t.name), exposedTools: exportToolSchemas().map(s => s.name)}).declaredToolsOnly === true`.
- Positive regression scenario: the production verifier's `security` record reports `declaredToolsOnly: true` and V9 passes, while a documented alias still resolves through `findTool`.
- Negative regression scenario: injecting an actually undeclared tool (e.g. `shell_exec`) still sets `declaredToolsOnly=false` and fails V9.
- Collision: the `v9-tool-boundary-security` report (not in this batch) treats the boundary as currently sound; this finding contradicts that premise, so its verdict and any V9 fix must be coordinated rather than applied independently.

## Enhancement pass summary

| Finding | Original | Disposition | Fix assessment |
|---|---|---|---|
| F-13-01 | Medium | Confirmed (re-verified `tools/registry.ts:778-780`; callers `validity/production-verifiers.ts:83`, `validity/capabilities.ts:245`, `validity/evidence.ts:444`; doc claim `lat.md/tools.md:7`) | Valid as written (doc correction is the low-risk option) |
| F-13-02 | Low | Confirmed (re-verified `tools/tool-codes.ts:898-903`; caller `runner/dispatcher.ts:683`) | Valid as written |
| F-13-03 | Low | Confirmed (re-verified `providers/prompt.ts:322-366`, slice `:365`) | Valid as written; measuring the registry size first would be prudent |
| F-13-04 | Low | Confirmed (re-verified `runner/dispatcher.ts:512-529`, `:1208-1237`; `providers/prompt.ts:327-329`; `tools/registry.ts:843-859`) | Valid as written |
| NEW-01 | - | New (High): declared/exposed alias mismatch fails V9 by construction | - |

Counts: confirmed 4, corrected 0, invalidated 0, new 1. Evidence classes: all source-verified; runtime not re-probed.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F-13-01 | Medium | OPEN | `tools/registry.ts:955-957` still returns only `nonPlaceholderTools()`; the provider path is `providers/prompt.ts:1062-1081` via `exportToolSchemas` |
| F-13-02 | Low | OPEN | `tools/tool-codes.ts:898-903` still normalizes result codes; tool names resolve in `tools/registry.ts:871-876` |
| F-13-03 | Low | OPEN | `providers/prompt.ts:324-367` still slices the `Available tools:` text line at `maxNames` (200) |
| F-13-04 | Low | OPEN | `runner/dispatcher.ts:522-534` (admission set) still does not filter `PLACEHOLDER_TOOL_NAMES`; discovery does at `providers/prompt.ts:329-331` |
| NEW-01 | High | OPEN | `tools/registry.ts:951-957` vs `:1021-1036`: `exportToolSchemas` appends alias entries, so `measureToolBoundary` (`validity/capabilities.ts:283-296`) reports `declaredToolsOnly=false`; no register fix |
<!-- closure-pass:end -->
