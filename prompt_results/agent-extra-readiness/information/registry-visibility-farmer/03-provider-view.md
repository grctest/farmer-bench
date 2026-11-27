# Stage 3 — Provider view

Does `providerVisibleTools` hide only gated placeholders, not usable info tools?

## What works

- `providerVisibleTools` (`src/farmbench/tools/registry.ts:736-738`) is exactly `TOOL_REGISTRY.filter(tool => tool.placeholder !== true)` — placeholders only. `get_info_network` and `scout_field_visit` have no `placeholder` flag, so they are included. **[source-verified]**
- Its live callers are registry construction (`installRegisteredToolNames` at line 647), schema cache (814) and validity evidence (`src/farmbench/validity/evidence.ts:127`); none of these is the per-phase provider tool list. **[source-verified]**
- The actual provider view is `src/farmbench/providers/prompt.ts#providerToolsForSession:734-754`, which starts from `availableTools(session)` (phase/state-gated) and applies perturbation renames. **[source-verified]**

## What is broken / missing

- The docs imply `providerVisibleTools` is the provider-facing visibility filter, but it is not phase/state aware. An agent using it as "what I can call now" would over-discover. **[source-verified]**

## Fix

Rename to `nonPlaceholderTools` (with a compatibility alias) and document `providerToolsForSession`/`availableToolsForState` as the authoritative discoverable set.
