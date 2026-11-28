# Stage 3 — Call translation

**Question:** does `translatePerturbedCall` restore the canonical tool name and every argument field name exactly?

## What works

- `src/farmbench/runner/perturbation.ts#translatePerturbedCall:169-189` restores canonical names via `canonicalToolName` (`:120-133`), preserves `callId`, and translates metric areas via `translateMetricAreas:151-163`. Its live caller is `src/farmbench/providers/session.ts#runProviderDay`, covering both native and text call channels (`session.ts:806-830`). **[source-verified]**

## What is broken / missing

- **F1 (HIGH, residual):** the `units` profile (`perturbation.ts:63,230-233`) instructs the model to "report and submit areas in hectares using `area_hectares`", and `translateMetricAreas:155-160` converts that key back to `acres`. But `area_hectares`/`areaHectares` appear nowhere in `src/farmbench/tools/input-schema-fallbacks.json` or any hand-written schema; `providerToolsForSession` only reorders schema properties and leaves argument names canonical. A model obeying the prompt sends a key the closed validation schema rejects as `VALIDATION_ERROR` before `translatePerturbedCall` can help (it runs later, at `session.ts:829`). **[source-verified]**

## How to fix

- Add `area_hectares`/`areaHectares` to `TOOL_ARG_KEYS_BY_NAME`/validation keys for tools with acre arguments, or change the prompt to say areas are *displayed* in hectares while `acres` remains the argument name. Symbols: `src/farmbench/runner/perturbation.ts#translateMetricAreas`, `src/farmbench/tools/input-schema-fallbacks.json`.
