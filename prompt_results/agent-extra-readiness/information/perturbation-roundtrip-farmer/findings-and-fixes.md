# Findings and fixes — perturbation-roundtrip farmer

All findings **[source-verified]** with file/symbol and live-caller chain. No runtime probe (`bun` unavailable; no provider authorization).

## F1 — HIGH: `units` profile instructs an argument no tool schema accepts

`src/farmbench/runner/perturbation.ts#applyPromptPerturbation:230-233` appends "report and submit areas in hectares using `area_hectares`", and `translateMetricAreas:151-163` converts that key back to `acres`. But direct search across `src/` finds `area_hectares`/`areaHectares` only in `perturbation.ts` — no entry in `src/farmbench/tools/input-schema-fallbacks.ts` or any hand-written schema. `providerToolsForSession` (`src/farmbench/providers/prompt.ts:734-754`) only calls `reorderSchemaProperties` (reverses property order) and leaves names/keys canonical. A model obeying the `units` prompt sends a key the closed `validationInputSchema` rejects as `VALIDATION_ERROR` before `translatePerturbedCall` can help (it runs later, at `session.ts:829`).

**Fix:** add `area_hectares`/`areaHectares` to `TOOL_ARG_KEYS_BY_NAME`/validation keys for tools with acre arguments, or change the prompt to say areas are displayed in hectares while `acres` remains the argument name.

## F2 — MEDIUM: no independent verifier recomputes canonical state across profiles

`src/farmbench/validity/gates.ts#ValidityVerifiers:93-100` exposes only `recomputeCommittedSeedSetHash` and `verifyArchive`; neither re-runs a perturbed profile. `evaluateValidityGates` uses them at lines 199/212 and fails closed if absent, but there is no cross-profile state verifier and no metamorphic relation for perturbation — `src/farmbench/validity/**` mentions `perturbation` only as a pinned V1 knob (`gates.ts:295,313`; `disclosure.ts:118,145`). A silent canonical mismatch would not be caught.

**Fix:** add `verifyProfileParity?: (baselineHash: string, perturbedHash: string) => boolean` to `ValidityVerifiers`, produce both hashes from a scripted profile sweep, and fail V1 closed when absent or false.

## F3 — LOW: `perturbedToolList` has no live caller

`src/farmbench/runner/perturbation.ts#perturbedToolList:136-141` is defined but never called in `src/`; naming is done per-schema via `perturbedToolName` in `src/farmbench/providers/prompt.ts#providerToolsForSession:748` and per-name in `applyPromptPerturbation:213-216`. Behaviour is consistent, but the docs' named helper is dead code.

**Fix:** route both advertising sites through `perturbedToolList(names, id)` (e.g. in `providerToolsForSession` and the `Available tools:` regex replacement), or remove the helper from docs and code.

## Passing checks (source-verified)

- `applyPromptPerturbation` (`perturbation.ts:202-236`) takes/returns only strings; canonical state is never an argument.
- `translatePerturbedCall` (`perturbation.ts:169-189`) restores canonical tool names via `canonicalToolName` and preserves `callId`.
- Live translation call covers both native and text call channels: `src/farmbench/providers/session.ts:806-830`.
- Canonical calls reach `invokeBatch` (`session.ts:844`) → `invokeTool` → real state mutation; transcript names/arg hashes are canonical (`session.ts:831-845`).
- Provider schemas use the same phase/state availability set as the dispatcher (`prompt.ts:738-745`; `dispatcher.ts:1155-1159`).
