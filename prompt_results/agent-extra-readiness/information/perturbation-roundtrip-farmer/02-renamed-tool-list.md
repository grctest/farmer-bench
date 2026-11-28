# Stage 2 — Renamed tool list

**Question:** does `perturbedToolList` give the model consistent renamed names for the phase's tools?

## What works

- Renaming is applied consistently per schema via `src/farmbench/runner/perturbation.ts#perturbedToolName` in `src/farmbench/providers/prompt.ts#providerToolsForSession` and per name in `applyPromptPerturbation` (`perturbation.ts:213-216`); both use the same `canonicalToolName` inverse map. **[source-verified]**

## What is broken / missing

- **F3 (LOW, residual):** `src/farmbench/runner/perturbation.ts#perturbedToolList:136-141` is defined but has no live caller in `src/`. Naming is done per-schema/per-name instead, so the docs-named helper is dead code. **[source-verified]**

## How to fix

- Route both advertising sites through `perturbedToolList(names, id)` (in `providerToolsForSession` and the `Available tools:` regex replacement), or remove the helper from docs and code.
