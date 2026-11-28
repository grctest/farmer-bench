# Findings and fixes — perturbation-roundtrip farmer

Re-run against current `src/`. All findings **[source-verified]** with file/symbol and live-caller chain. No `[runtime-probed]` evidence (bun unavailable; no provider authorization). No earlier finding was fixed by recent changes.

## F1 — HIGH: `units` profile instructs an argument no tool schema accepts (residual)

`src/farmbench/runner/perturbation.ts#applyPromptPerturbation:230-233` appends "report and submit areas in hectares using `area_hectares`", and `translateMetricAreas:151-163` converts that key back to `acres`. `area_hectares`/`areaHectares` are absent from `src/farmbench/tools/input-schema-fallbacks.json` and every hand-written schema; `src/farmbench/providers/prompt.ts#providerToolsForSession` only reorders properties and leaves keys canonical. A model obeying the prompt sends a key the closed validation schema rejects as `VALIDATION_ERROR` before `translatePerturbedCall` runs (`src/farmbench/providers/session.ts:829`). **[source-verified]**

**Fix:** add `area_hectares`/`areaHectares` to the validation key sets for acre-bearing tools, or change the prompt to say areas are displayed in hectares while `acres` remains the argument name.

## F2 — MEDIUM: no independent verifier recomputes canonical state across profiles (residual)

`src/farmbench/validity/gates.ts#ValidityVerifiers:94-100` exposes only `recomputeCommittedSeedSetHash` and `verifyArchive`; there is no cross-profile state verifier and no metamorphic relation for perturbation in `src/farmbench/validity/**` (only a pinned V1 knob). A silent canonical mismatch between baseline and renamed would not be caught. **[source-verified]**

**Fix:** add `verifyProfileParity?: (baselineHash, perturbedHash) => boolean` to `ValidityVerifiers`, produce both hashes from a scripted profile sweep, and fail V1 closed when absent or false.

## F3 — LOW: `perturbedToolList` has no live caller (residual)

`src/farmbench/runner/perturbation.ts#perturbedToolList:136-141` is defined but never called in `src/`; naming is done per-schema via `perturbedToolName` in `src/farmbench/providers/prompt.ts#providerToolsForSession` and per-name in `applyPromptPerturbation`. Behaviour is consistent, but the named helper is dead code. **[source-verified]**

**Fix:** route both advertising sites through `perturbedToolList(names, id)`, or remove the helper from docs and code.

## Passing checks

- `applyPromptPerturbation` takes/returns only strings; canonical state is never an argument. **[source-verified]**
- `translatePerturbedCall` restores canonical names via `canonicalToolName` and preserves `callId`. **[source-verified]**
- Live translation covers native and text call channels; canonical calls reach `invokeTool` → real mutation. **[source-verified]**
- Provider schemas and dispatcher admission use the same `availableTools(session)` set. **[source-verified]**
