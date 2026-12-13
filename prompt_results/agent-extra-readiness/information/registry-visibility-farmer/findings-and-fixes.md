# Findings and fixes

Severity scale: **High** = evidence/security gate is wrong or a documented callable tool is
dead; **Medium** = visibility inconsistency; **Low** = latent or no-op. Every finding cites
source symbols with the caller chain. No runtime probe was executed
(`prompt_results/_rerun/RULES.md`).

## R1 (High) — Alias tools are published, unresolvable at dispatch, and break V9 boundary evidence

**Evidence.** `exportToolSchemas()` appends `consultationAliasToolEntries` and
`ENV_ALIAS_TOOLS` (`tools/registry.ts:1052-1068`), which contain `request_consultation`
(`registry/consultation.ts:30-32`, `385-420`) and six env aliases
(`input-schema-fallbacks.ts:16-23`). None is in `TOOL_REGISTRY`/`TOOLS_BY_PHASE`
(`registry.ts:133-150`, `883-895`), so:

- `availableToolsForState` (`registry.ts:955-978`) never returns them;
- `providerToolsForSession` (`providers/prompt.ts:1062-1081`) filters schemas by
  `availableTools(session)` and drops them;
- `invokeToolCore` admission (`runner/dispatcher.ts:1220-1248`) rejects them with
  `PHASE_NOT_ALLOWED`;
- `findTool` (`registry.ts:900-906`) still resolves them.

**Caller chain (security).** `validity/production-verifiers.ts:107-130` →
`capabilityEnforcementReport({declaredTools: providerVisibleTools(), exposedTools: exportToolSchemas()})`
→ `measureToolBoundary` (`validity/capabilities.ts:283-296`). The seven exposed aliases are
undeclared, so `declaredToolsOnly` is false and `pass` is false
(`capabilities.ts:328-343`); `productionVerifiersSatisfied` then fails when V9 evidence is
present (`production-verifiers.ts:180-190`).

**Impact.** A callable-in-name-only tool family, plus a release-path V9 inconsistency: the
security report the verifier computes contradicts the registry.

**Fix.** Register aliases as first-class tools in `TOOL_REGISTRY` (same handler, phase
`'*'`, `available` delegating to the canonical tool) so all sets agree, or remove them from
`exportToolSchemas` and `findTool`. Add a unit test asserting
`new Set(exportToolSchemas().map(s => s.name))` equals `new Set(providerVisibleTools().map(t => t.name))`
and that every exported schema name is dispatchable in its phase.

## R2 (Medium) — Placeholder and `agentSafe` filters are no-ops; dispatcher does not honour placeholders

**Evidence.** `PLACEHOLDER_TOOL_NAMES` is empty (no `placeholder: true` entries in
`tools/registry/**` or `tools/livestock/**`), and `providerVisibleTools` is
`nonPlaceholderTools` (`registry.ts:981-988`, `1029-1034`). The dispatcher's admission set
(`availableToolsForSession`, `runner/dispatcher.ts:523-540`) does not filter placeholders,
and `visibleToolNames` does (`providers/prompt.ts:329-331`). `ToolDefinition.agentSafe` is
documented as a provider-exposure control (`tools/registry-types.ts:69-71`) but is read
nowhere except `toolViewFor` (`registry.ts:1020`).

**Impact.** Latent today. If a placeholder or an `agentSafe: false` tool is added, it would
be hidden from the prompt but still admitted by the dispatcher, and `agentSafe` would have
no effect at all.

**Fix.** Enforce both flags in `availableToolsForSession` (single admission authority), or
remove `agentSafe`; add a synthetic-registry test covering a placeholder and an unsafe tool.

## R3 (Medium) — Three independent tool-name alias systems; `canonicalToolCode` is not one

**Evidence.** `canonicalToolCode` normalizes result codes (`tools/tool-codes.ts:895-905`,
used at `runner/dispatcher.ts:694`), not tool names. Tool-name aliasing is split across
`findTool` (`registry.ts:900-906`: consultation + env aliases), `resolveEnablingTool`
(`engine/observe-alerts.ts` over `ENABLING_TOOL_NAME_ALIASES`) and `canonicalToolName`
(`runner/perturbation.ts:132-141`).

**Impact.** The same advertised name can be valid in one layer and unknown in another
(R1 is one instance); enabling-tool hints and provider aliases cannot be reasoned about
from one authority.

**Fix.** Create one `resolveToolName(name)` map built from the registry plus explicit alias
tables, and use it in `findTool`, hint resolution, schema fallback and perturbation
inversion. Document that `canonicalToolCode` is result-code-only.

## R4 (Medium) — Text-only discovery is capped at 200 names with no coverage assertion

**Evidence.** `visibleToolNames` slices to `MAX_PROMPT_TOOL_NAMES` (200)
(`providers/prompt.ts:324-368`, `MAX_PROMPT_TOOL_NAMES = 200` at `prompt.ts:212`), while native
schemas carry the full set (`prompt.ts:1062-1081`). A text-only caller sees only the slice.
No test asserts that the named information tools survive the ordering.

**Impact.** With a large registry, an info tool can be callable and admitted yet absent from
the text prompt - the exact "callable-but-undiscoverable" defect the prompt names - and the
ordering is heuristic (actionable, expansion, tail).

**Fix.** Add an assertion that every `'*'` information-domain tool (`get_info_network`,
`scout_field_visit`, `get_observation`, advice reads) is present in the slice for a default
state, or reserve a slot for info-domain tools as is done for persona-critical levers
(`PERSONA_CRITICAL_OPPORTUNITY_IDS`, `engine/observe.ts:100-123`).

## R5 (Low) - Alias resolution in findTool is untestable end-to-end

**Evidence.** The only consumers of the aliases are `findTool` and schema fallback
(`input-schema-fallbacks.ts:1894-1897`); a dispatch of the alias is always rejected (R1).
The unit tests cover only registered tools.

**Impact.** Alias code can rot silently.

**Fix.** Covered by the R1 decision: either make aliases dispatchable and test them, or delete them.
