# Stage 3 — Provider view

## Question

Does `providerVisibleTools` hide only gated placeholders, never a usable info tool?

## Intended contract (docs)

`lat.md/tool-domains.md#Registry groups:11` states `providerVisibleTools` hides gated placeholders from providers and `PLACEHOLDER_TOOL_NAMES` excludes them. `lat.md/tool-domains.md#Registry groups:11` also names `exportToolSchemas` as the provider-facing schema view. `lat.md/providers.md#Fidelity and perturbation:27-29` says observability changes what the model sees, never canonical state.

## What works

- `providerVisibleTools` is exactly "registered tools minus gated placeholders" (`src/farmbench/tools/registry.ts#providerVisibleTools:493-495`), and `PLACEHOLDER_TOOL_NAMES` is derived from the same `placeholder === true` flag (`:537-542`). Probe: `providerVisible` count = **403** in every phase, and both info tools are present in it in all four phases. So the provider view never hides a usable info tool — the registry-level contract holds.
- `exportToolSchemas` projects one descriptor per provider-visible tool with a closed schema (`registry.ts#exportToolSchemas:559-...`), and is cached by `SCHEMA_CACHE` (`:545-556`). Both info tools have hand-written/generated schemas here.
- `providerToolsForSession` (`src/farmbench/providers/prompt.ts#providerToolsForSession:470-489`, called from `providers/session.ts:481`) intersects `exportToolSchemas()` with the phase's `availableTools(session)`; native schema counts were 390/390/392/164 and **both info tools were in the native schema set in all four phases**, including night.

## What is broken or missing for an AI agent

- **Native schemas are advertised at night for a tool that cannot be called.** The native schema path filters on `availableTools(session)` only, not on the dispatcher's non-interactive guard. At night it emits a `scout_field_visit` schema while `invokeTool` returns `PHASE_NOT_ALLOWED`. The provider is therefore handed a callable-looking schema for an uncallable tool; this is F2 seen from the schema side.
- **`providerVisibleTools` is a static registry view, not a phase view.** Its live callers are `registry.ts#exportToolSchemas` (schema projection) and `validity/evidence.ts#collectAutomatedValidityEvidence:122` (declares tools for evidence). No caller treats it as the per-phase discovery contract; per-phase discovery is `providerToolsForSession`. The two layers are consistent on placeholders but diverge on night callability.

## Fix

1. Apply the same night-mutation filter from Stage 2 inside `providerToolsForSession` (or in `availableTools` itself) so the emitted native schemas match `invokeTool` callability by construction.
2. Add a parity assertion (test) that for every phase, `providerToolsForSession(session)` is a subset of tools whose `invokeTool` does not return `PHASE_NOT_ALLOWED` for a valid no-op call.

## Evidence citations

`src/farmbench/tools/registry.ts#providerVisibleTools:493-495`, `#PLACEHOLDER_TOOL_NAMES:537-542`, `#exportToolSchemas:559-...`, `#SCHEMA_CACHE:545-556`; `src/farmbench/providers/prompt.ts#providerToolsForSession:470-489`; `src/farmbench/providers/session.ts:481`; `src/farmbench/validity/evidence.ts:122`; `--seed 1` probe `probes/out-visibility.json` fields `counts.providerVisible`, `counts.nativeSchemas`, `visibility.*.providerVisible`, `visibility.*.nativeSchema`.
