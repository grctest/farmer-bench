# Stage 2 — State gating

Does `availableToolsForState` filter by phase and farm state without hiding callable tools?

**Yes for every tool in `TOOL_REGISTRY`.** `availableToolsForState(state, phase)`
(`tools/registry.ts:955-978`) starts from `toolsForPhase(phase)` and removes a tool when:

- its `available(state)` predicate is false;
- its `prerequisite` domain is inactive (`hasDomain`);
- it is `hire_contractor` and external labour is disallowed;
- it is a livestock-only tool and the `livestock` domain is inactive (with `sell_product`
  exempted when processed/value-added inventory exists).

The dispatcher's admission set is `availableToolsForSession`
(`runner/dispatcher.ts:523-540`), which is exactly `availableToolsForState` plus the
reflection filter (`memory`, `end_day`, `reflect` and read-only tools). `invokeToolCore`
rejects any name outside that set (`dispatcher.ts:1220-1248`) with `PHASE_NOT_ALLOWED` (or
`NO_CREW` when a labour tool has no employed crew). So the advertised set and the admitted
set are the same set for registered tools.

## Gaps

- **Alias tools are outside the registry.** `availableToolsForState` can never return
  `request_consultation` or the six env aliases because `toolsForPhase` only iterates
  `TOOL_REGISTRY` (`registry.ts:883-895`, `938-940`), even though `exportToolSchemas`
  publishes them (`registry.ts:1064-1068`). They are therefore listed in the provider
  schema export but neither advertised nor admitted. See 06-canonical-alias.md.
- **Placeholders are not filtered here.** `availableToolsForState` does not consult
  `placeholder`, and the dispatcher does not either; only the prompt/schema views filter
  `PLACEHOLDER_TOOL_NAMES` (`registry.ts:1029-1034`; `providers/prompt.ts:329-331`). With no
  current placeholder entries this is latent, but a future placeholder would be callable
  while undiscoverable. See findings R2.
- **`agentSafe` is never read.** `ToolDefinition.agentSafe` is documented as controlling
  provider exposure (`tools/registry-types.ts:69-71`) but no visibility path checks it
  (`registry.ts:1020` only copies it into `ToolView`). No tool currently sets it false.

**Runtime not re-probed.**
