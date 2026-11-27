# Stage 3 — Call translation

Does `translatePerturbedCall` restore the canonical tool name and every argument field name exactly?

## What works

- `translatePerturbedCall` (`src/farmbench/runner/perturbation.ts:169-189`) restores the name via `canonicalToolName`, preserves `callId`, and copies arguments. Unknown names are preserved so the dispatcher returns `UNKNOWN_TOOL` (167-168). **[source-verified]**
- For `reordered`, it reverses key order (146-148, 180-182) — object key order has no handler semantics, so the round trip is lossless. For `reworded`, no call transformation occurs. **[source-verified]**
- For `units`, `translateMetricAreas` (151-163) converts `area_hectares`/`areaHectares` to `acres` and removes the hectare keys, with a finite-number guard. **[source-verified]**
- Live caller: `src/farmbench/providers/session.ts#runProviderDay:828-830` maps **all** raw calls (native or text-parsed) through `translatePerturbedCall` before `invokeBatch` at line 844. **[source-verified]**

## What is broken / missing

- The hectare argument the translator expects is not in any tool schema (01-perturbation-contract.md), so the translation branch is unreachable through the documented prompt path — the model cannot legally emit `area_hectares`. **[source-verified]**
- `translatePerturbedCall` does not invert `perturbedToolList` explicitly; it relies on the `_v2` suffix convention. A future profile with a non-suffix rename map would silently fail to translate. **[source-verified]**

## Fix

Expose the hectare argument in schemas or change the prompt; document that translation is suffix-based and derive it from the same rename map used for advertising.
