# Step 4 — Consolidation proposal (prose only)

Evidence: **[SRC]**. No source changed.

## C-1: persisted-state envelope schema (finding 2, Medium)
**Location**: `src/farmbench/persistence/persisted-json.ts#parsePersistedState:82-139` — the top-level key list is duplicated from the state model and the function returns `value as FarmState` at `:139`.
**Fix**: introduce a TypeBox state-envelope schema compiled with `sharedAjv` in `catalog/validate.ts`, require the same top-level keys and phase enum as today, replace the manual sequence, and keep `assertStateInvariants` after parsing. Do not loosen any currently required key; verify with `bun test tests/unit/p0-canonical-persistence.test.ts` and `bun run catalog`.

## C-2: single compile helper (finding 3, Low)
**Locations**: `catalog/validate.ts#compiled:20` and `runner/tool-validation.ts#TOOL_ARG_VALIDATORS:16` are separate identity-keyed maps over the same `sharedAjv`.
**Fix**: expose `compileWithSharedAjv(schema)` from `catalog/validate.ts` and use it at both call sites. Memoization-only; no behavior change.

## C-3: result-code registration (finding 1, Medium)
**Location**: `tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` vs the literal `WINDOW_OVERLAP` that fails `crossfixes-codes-schema.test.ts:64`.
**Fix**: add the code to the registered seam (or normalize the emitter), then require the suite to pass. No published code value changes for consistent inputs.

## Guardrails
No rejection is loosened, no published code is changed, and no persisted field is made optional by these proposals.
