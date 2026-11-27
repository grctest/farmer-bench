# Stage 2 — Renamed tool list

## Question

Does `perturbedToolList` give the model a consistent set of renamed names for the phase's tools, and is the rename map reversible against the canonical registry?

## Intended contract (docs)

`lat.md/providers.md#Fidelity and perturbation` expects the profile to rewrite tool names while translating calls back. `lat.md/tools.md#Tool registry` (7–11) and `#Observations` (19–24) describe one canonical registry and phase-filtered tool lists. `lat.md/tool-domains.md#Schema fallbacks` and `#Argument normalization` (31–41) cover the provider-facing schema view. The prompt under audit specifically asks to "find its live callers; is the rename map consistent and reversible against the canonical registry?"

## What works

- `perturbedToolName` (`perturbation.ts:109-117`) appends `_v2`; `canonicalToolName` (120–133) strips it only when present and length > suffix; `perturbedToolList` (136–141) maps a list through `perturbedToolName`.
- Live probe over all 403 registered tools (`probe-roundtrip.ts`): round-trip `canonicalToolName(perturbedToolName(n,'renamed'),'renamed') === n` failures = **0**; alias collisions = **0**; canonical tool names ending in `_v2` = `[]`. The map is consistent and reversible against today's registry.
- The provider-facing native schema path does apply the same rename: `src/farmbench/providers/prompt.ts#providerToolsForSession:470-490` sets `name: perturbedToolName(schema.name, perturbation)` (line 484) and `inputSchema: reorderSchemaProperties(...)` (486). Live caller: `src/farmbench/providers/session.ts:481`.

## What is broken or missing for an AI agent

- **`perturbedToolList` has no live production caller.** Grep across `src/` finds only its definition (`perturbation.ts:136`). It appears in `tests/unit/runner/agent-surface.test.ts:228` and nowhere else. The actual prompt tool list is built by `src/farmbench/providers/prompt.ts#visibleToolNames:166-177` (canonical names, truncated to 200), then rewritten in-place by the regex in `applyPromptPerturbation` (`perturbation.ts:209-218`). So the dedicated published helper is dead code; the rename happens through two independent code paths (prompt regex + native-schema `perturbedToolName`) with no shared source of truth.
- The prompt text list is truncated to `MAX_PROMPT_TOOL_NAMES` = 200 while native schemas carry all tools; the two surfaces can disagree about which renamed names exist. This is consistent with `lat.md/providers.md#Fidelity and perturbation`'s note that the text `Available tools:` line lists at most 200 names while native schemas carry the complete surface — but it means a text-only agent cannot discover the full renamed surface.
- Rename is positional-suffix based, not registry-bound: any future canonical tool literally ending in `_v2` would be mis-stripped by `canonicalToolName`. Probe confirms no such tool exists today (Low, latent).

## Fix

1. Make `perturbedToolList` the single source of truth: have `visibleToolNames` return canonical names and pass them through `perturbedToolList(session, profile)` inside `buildDayPrompt`, and have `providerToolsForSession` build its rename map from the same helper.
2. Alternatively, delete `perturbedToolList` and its test assertion if the regex + schema paths are intended to remain authoritative; do not leave a misleading published helper.
3. Derive the alias map from the registry at startup and reject collisions / `_v2`-suffixed canonical names in an invariant check.

## Evidence citations

`lat.md/providers.md#Fidelity and perturbation`; `lat.md/tools.md#Tool registry:7-11`; `lat.md/tool-domains.md#Argument normalization:37-41`; `src/farmbench/runner/perturbation.ts#perturbedToolName:109-117`, `#canonicalToolName:120-133`, `#perturbedToolList:136-141`; `src/farmbench/providers/prompt.ts#visibleToolNames:166-177`, `#providerToolsForSession:470-490`; `src/farmbench/providers/session.ts:481`; `tests/unit/runner/agent-surface.test.ts:228`; probe fields `toolCount`, `roundTripFailureCount`, `aliasCollisions`, `canonicalNamesEndingV2`.
