# Registry-visibility farmer — audit report

Entity: phase/state gating hides unusable information tools from the provider while the
registry still declares them.

- Prompt: `prompts/extra-prompts/information/13-registry-visibility-farmer.md`
- Lens: discovery and gating stay consistent, observable and correct.
- Source root: `/workspace/farmer-bench/src/farmbench` (read-only audit).
- Fixed setup: `--seed 1`; 365-day horizon. **Runtime not re-probed** (source-only audit
  per `prompt_results/_rerun/RULES.md`); no dispatcher probe or model provider was run.

## Overall verdict

**ready-with-findings.** For registered tools the visibility chain is consistent: the
prompt's tool list, native schemas and dispatcher admission all derive from
`availableTools(session)`, which is `availableToolsForState` plus the reflection filter.
The two named information tools (`get_info_network`, `scout_field_visit`) are phase `'*'`,
ungated by state, and have real handlers.

The registry has a real visibility inconsistency around **alias tools**:

1. `exportToolSchemas()` publishes seven alias names (`request_consultation` plus six
   `ENV_TOOL_NAME_ALIASES`) that are absent from `TOOL_REGISTRY`. They are not in
   `availableToolsForState`, so the provider view filters them out and the dispatcher
   rejects them at the admission check. `findTool` still resolves them, so the alias layer
   is half-wired.
2. Because `capabilityEnforcementReport` compares `providerVisibleTools()` (declared)
   with `exportToolSchemas()` (exposed) for exact set equality, that mismatch yields
   `declaredToolsOnly: false` and `security.pass: false` - the V9 verifier's own evidence
   is inconsistent with the registry.
3. `PLACEHOLDER_TOOL_NAMES` is empty and `agentSafe` is never enforced, so two
   visibility filters are currently no-ops; the dispatcher does not filter placeholders,
   so a future placeholder would be hidden from the prompt but callable if guessed.

## What works

- `availableToolsForState` applies phase, `available(state)`, prerequisite domains,
  external-labour and livestock gating (`tools/registry.ts:955-978`); the dispatcher checks
  the same set before a handler runs (`runner/dispatcher.ts:523-540`, `1220-1248`).
- `providerToolsForSession` filters the exported schemas to exactly that set
  (`providers/prompt.ts:1062-1081`), and `visibleToolNames` prioritizes actionable and
  expansion tools before slicing to 200 (`providers/prompt.ts:324-368`).
- `get_info_network` and `scout_field_visit` are declared phase `'*'` with no state gate
  (`tools/registry/observe.ts:1516-1531`, `tools/registry/info-economy.ts:591-...`).
- Every `ToolEnvelope` carries the live `availableTools` list
  (`runner/dispatcher.ts:321-344`, `722`), so the agent can rediscover tools from any result.

## Documents

| File | Stage |
|---|---|
| [01-registry-declaration.md](01-registry-declaration.md) | Registry declares info tools for all phases |
| [02-state-gating.md](02-state-gating.md) | Phase/state filtering |
| [03-provider-view.md](03-provider-view.md) | What the provider is shown |
| [04-discovery.md](04-discovery.md) | Prompt line and native schemas |
| [05-invocation.md](05-invocation.md) | Listed tool reaches `invokeTool` |
| [06-canonical-alias.md](06-canonical-alias.md) | Alias resolution |
| [07-phase-transition.md](07-phase-transition.md) | No stale locks across phases |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Info changes a decision |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | What was and was not verified |

Verdict scale: `ready` / `ready-with-findings` / `not-ready`.
