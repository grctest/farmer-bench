# Stage 1 — Perturbation contract

Does `applyPromptPerturbation` rewrite only prompt text and leave canonical state untouched?

## What works

- `applyPromptPerturbation` (`src/farmbench/runner/perturbation.ts:202-236`) takes `prompt: string` and returns `string`. For `renamed`, it rewrites only the `^Available tools: (.*)\.$` line (210-217) using `perturbedToolName`; other profiles add an instruction line (219-235). It has no `FarmState` parameter. **[source-verified]**
- Its live caller is `src/farmbench/providers/prompt.ts#buildDayPrompt:460` — `return { prompt: applyPromptPerturbation(basePrompt, perturbation), body }`. **[source-verified]**
- `displayAreaFields` (`perturbation.ts:264-281`) is applied to the observation body at `prompt.ts:430`, again a derived view. **[source-verified]**

## What is broken / missing

- The `units` profile's added line instructs the model to "report and submit areas in hectares using `area_hectares`" (`perturbation.ts:232`), but `area_hectares`/`areaHectares` occur nowhere in any tool schema (`src/farmbench/tools/input-schema-fallbacks.ts` has no such keys; direct search across `src/` finds them only in `perturbation.ts:155,159,160,232`). A model following the prompt sends an argument the dispatcher rejects. **[source-verified]**

## Fix

Either add `area_hectares`/`areaHectares` to the generated tool schemas (and keep the translation) or change the prompt line to say areas are *displayed* in hectares while arguments remain `acres`.
