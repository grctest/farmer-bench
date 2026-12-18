# Stage 1 — Perturbation contract

**Question:** does `applyPromptPerturbation` rewrite only prompt text and leave canonical state untouched?

## Documented intent

- `lat.md/providers.md#Fidelity and perturbation` (lines 57–63): "Observability and perturbation change what the model sees, never canonical state." The profile "rewrites names and field labels while translating calls back."
- `lat.md/runner-internals.md#Session snapshots and perturbation` (lines 39–45): perturbation profiles are `baseline`, `reworded`, `renamed` (a `_v2` tool-name suffix), `reordered` and `units`; "applied at the provider boundary only", with `translatePerturbedCall` mapping back before dispatch, "so tools, state and canonical call semantics never change."
- `lat.md/runner-internals.md#Replay timelines and perturbation` (lines 95–101): `applyPromptPerturbation` "adds 'Interface variant' hints and rewrites only the `Available tools:` line via `perturbedToolList`".

## Source trace (source-verified)

- `src/farmbench/runner/perturbation.ts#applyPromptPerturbation` (lines 222–257) takes `(prompt: string, id, rewordMap?)` and returns a **string**. It has no `FarmState`, `ToolSession` or dispatcher parameter, so it cannot touch state by construction.
- `src/farmbench/runner/perturbation.ts#PERTURBATION_PROFILES` (lines 30–69) and `#perturbationProfile` (lines 77–81) define the five profiles; `baseline` returns the prompt unchanged (line 228).
- **Live caller chain:** `src/farmbench/providers/session.ts#runProviderDay` → `src/farmbench/providers/prompt.ts#buildDayPrompt` (`render()` at line 673) → `applyPromptPerturbation(basePrompt, perturbation, options.rewordMap)`. The returned string is the prompt sent to the adapter.
- `src/farmbench/providers/prompt.ts#providerToolsForSession` (lines 1070–1088) is the native-schema path: it renames schema `name` via `perturbedToolName` and reorders `inputSchema.properties` via `reorderSchemaProperties`. It also only shapes provider-visible metadata, not state.

## What works

- The contract is genuinely prompt/schema-only. No code path from `applyPromptPerturbation` reaches a dispatcher or a state setter.
- `baseline` is byte-identical (line 228), so it is a true control profile.
- The "Interface variant" hints (lines 238–252) are text-only and deterministic.

## What is broken or missing

1. **Field-label rewriting is documented but never implemented (F3, MEDIUM).** No profile renames an argument field label. `perturbedToolList` suffixes tool names only; `applyPromptPerturbation` edits one prompt line plus hint lines; `translatePerturbedCall` restores only the tool name, units and key order. The "label" half of the advertised perturbation is therefore untestable.
2. **`reworded` does not paraphrase (F6, LOW).** `rewordPromptText` (lines 212–219) is reachable only when a `rewordMap` is supplied, and no production caller supplies one (grep: `rewordMap` appears only in `perturbation.ts` and the `BuildDayPromptOptions` type/forward at `prompt.ts:125,676`). The profile only adds the "wording may differ" hint.
3. **The text cheat-sheet is not renamed (F2, MEDIUM).** `renderCoreToolSignatures` (`prompt.ts:982`) emits canonical names (`${name}(...)`) even under `renamed`, so the text channel presents a mixed vocabulary.

## Fix

- Either implement a deterministic, reversible field-label rename map for `renamed` and invert it in `translatePerturbedCall`, or amend `lat.md/providers.md#Fidelity and perturbation` to state that only tool names and display units/order are perturbed. See F3.
- Supply a deterministic `rewordMap` from run config or delete the dead option/branch and relabel `reworded` as hint-only. See F6.
- Route text-channel tool names through the same rename as the `Available tools:` line. See F2.
