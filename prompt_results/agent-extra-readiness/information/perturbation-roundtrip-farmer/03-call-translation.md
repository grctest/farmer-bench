# Stage 3 — Call translation

## Question

Does `translatePerturbedCall` restore the canonical tool name and every argument field name exactly, so a renamed call mutates the same canonical state?

## Intended contract (docs)

`lat.md/providers.md#Fidelity and perturbation`: perturbation "rewrites names and field labels while translating calls back." `lat.md/runner-internals.md#Replay timelines and perturbation`: `translatePerturbedCall` "maps renamed calls back to canonical tools." The audit lens asks whether the translated call "targets the wrong tool or field, silently changing the compared run."

## What works

- For the `renamed` profile, `translatePerturbedCall` (`perturbation.ts:169-189`) applies `canonicalToolName` to the name (strips `_v2`) and leaves args untouched (no arg field is renamed by that profile). Probe: `{name:'get_observation_v2', args:{fieldId:'F-001'}}` → `{name:'get_observation', args:{fieldId:'F-001'}}`; a canonical name passes through unchanged; `callId` preserved.
- Live caller is the documented one: `src/farmbench/providers/session.ts:805-807` maps every raw call through `translatePerturbedCall(call, options.perturbation)` before `invokeBatch` (line 821). Transcript records canonical names (`toolCalls: canonicalCalls.map(c => c.name)` at line 856), so the `_v2` alias never reaches persisted evidence or state.
- Dispatcher probe (`probe-roundtrip.ts`): `invokeTool(session,'get_observation_v2')` → `ok:false, code:'UNKNOWN_TOOL'`; `invokeTool(session,'get_observation', {})` after translation → `ok:true, code:'OK'`. So translation is both necessary and sufficient for a renamed call to reach a real handler.

## What is broken or missing for an AI agent

- **The `units` label profile breaks the arg-field contract.** `displayAreaFields` (`perturbation.ts:264-281`) converts area *values* to hectares but keeps the original key name (`acres`, `zoneAcres`, … in `AREA_KEYS` at 250–261). The prompt tells the model to submit `area_hectares` (`perturbation.ts:232`), and `translateMetricAreas` (150–163) only recognizes `area_hectares`/`areaHectares`. Probe: `displayAreaFields({acres:100},'units') → {acres:40.469}`; `translatePerturbedCall({area_hectares:40.469},'units') → {acres:100.001}` (correct inverse within rounding), but `translatePerturbedCall({acres:40.469},'units') → {acres:40.469}` — a call that copies the *displayed* key is silently left as 40.469 acres instead of 100. This is exactly a translated call targeting the wrong field and changing canonical state (Medium).
- Rounding drift in the inverse: 100 acres → 40.469 ha → 100.001 acres (0.001-acre drift). Across a full season this can change canonical hashes even when both profiles are "correct" within display precision (Low).
- `reordered` profile reverses arg object key order (`reverseKeys`, 146–148; applied at 180–182). Because canonical hashing ignores key order, this is harmless for state but is another label-level transform with no round-trip test across a full provider day.
- For `renamed` there is no validation that the suffix actually came from a registered tool; unknown names are intentionally preserved for `UNKNOWN_TOOL` (documented at 165–168), so a malformed alias fails loudly rather than silently — acceptable.

## Fix

1. Under `units`, emit hectare values under a distinct key (`area_hectares`) in `displayAreaFields`, and have `translateMetricAreas` also convert displayed `acres`-style keys when the active profile is `units`.
2. Use an exact inverse of the display rounding (store the unrounded factor or a canonical conversion) so acre→ha→acre returns the original value.
3. Add a provider-day test that issues the same mutation under `baseline`, `renamed`, and `units` and asserts identical canonical state hashes.

## Evidence citations

`lat.md/providers.md#Fidelity and perturbation`; `lat.md/runner-internals.md#Replay timelines and perturbation:73-77`; `src/farmbench/runner/perturbation.ts#translatePerturbedCall:169-189`, `#translateMetricAreas:150-163`, `#displayAreaFields:264-281`, `#AREA_KEYS:250-261`, `:232`; `src/farmbench/providers/session.ts:805-807,821,856`; probe fields `translatedCall`, `untranslatedResult`, `translatedResult`, units probe outputs.
