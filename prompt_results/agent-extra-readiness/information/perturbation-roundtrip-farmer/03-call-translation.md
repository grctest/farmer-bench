# Stage 3 — Call translation

**Question:** does `translatePerturbedCall` restore the canonical tool name and every argument field name exactly?

## Documented intent

- `lat.md/providers.md#Fidelity and perturbation` (line 59–61): perturbation "rewrites names and field labels while translating calls back".
- `lat.md/runner-internals.md#Replay timelines and perturbation` (line 101): `translatePerturbedCall` "strips the alias and converts hectare areas back through `translateMetricAreas` before the dispatcher sees the call, keeping canonical semantics intact".

## Source trace (source-verified)

- `src/farmbench/runner/perturbation.ts#translatePerturbedCall` (lines 180–201):
  - `name: canonicalToolName(call.name, id)` — exact suffix strip; no other name mapping exists.
  - `args`: copied; only three transformations exist — `translateMetricAreas` when `profile.areaUnit === 'hectares'`, `reverseKeys` when `profile.reverseParameterOrder`, otherwise a shallow copy.
  - `callId` preserved verbatim when defined; `args ?? {}` normalizes null.
- `src/farmbench/runner/perturbation.ts#translateMetricAreas` (lines 150–174): converts only explicit `area_hectares`/`areaHectares` keys to `acres`, then (only when `unitsHint` is true) rescales the keys in `AREA_KEYS` (lines 271–282).
- `src/farmbench/runner/perturbation.ts#reverseKeys` (lines 145–147): reverses JS object key insertion order.
- **Live caller chains:**
  1. Provider: `src/farmbench/providers/session.ts#runProviderDay` — `rawCalls.map(call => translatePerturbedCall(call, options.perturbation))` at lines 1117–1119; the resulting `canonicalCalls` go to `invokeBatch(session, canonicalCalls)` at line 1191.
  2. Human play: `src/farmbench/runner/play.ts#submitPlayCalls` — `calls.map(call => translatePerturbedCall(call, play.options.perturbation))` at lines 221–227, then `invokeBatch(play.session, dispatched)` at line 227.

## What works

- Tool-name restoration is exact and symmetric with `perturbedToolName`; there is no rename map that could target the wrong tool.
- **Argument field names are never renamed by any shipped profile.** `translatePerturbedCall` copies keys verbatim, so "restore every argument field name exactly" is trivially satisfied — there is nothing to undo. This is the key reason the suspected dead/advisory seam ("a translated call targets the wrong tool or field") does **not** manifest in current source.
- `callId` and args reach the dispatcher unchanged in content; idempotency fingerprints are computed on the canonical form (`session.ts:1120–1122`, `dispatcher.ts:1013–1016`).

## What is broken or missing

1. **The field-label half of the contract is absent (F3, MEDIUM).** No profile rewrites argument labels, so `translatePerturbedCall`'s field-name restoration is a no-op for every shipped profile. A future field-rename profile would need an explicit inverse map; today the benchmark cannot detect a label mistranslation.
2. **`unitsHint` is never enabled (F5, LOW).** Both live call sites call `translatePerturbedCall(call, perturbation)` without the third argument, so it defaults `false` (`perturbation.ts:183`). Under `units`, the prompt shows hectares (`prompt.ts:627`, `displayAreaFields`) and instructs the model to submit acres under the existing `acres` key; if the model instead emits a numeric hectare value under `acres`, no conversion occurs and settlement prices a 2.47× area. The explicit `area_hectares` path works, but nothing steers the model to it.
3. **`reordered` is presentation-only (F7, LOW).** `reverseKeys` changes key insertion order, which JS handlers do not observe; `reorderSchemaProperties` (lines 305–315) reorders displayed properties. There is no semantic round trip to verify.
4. **Baseline pass-through of a suffixed name (F4, MEDIUM).** `canonicalToolName('get_observation_v2', 'baseline')` returns the name unchanged. The committed parity test sends the literal `get_observation_v2` to a baseline session, which therefore gets `UNKNOWN_TOOL` — see [05-round-trip.md](05-round-trip.md).

## Fix

- Add a reversible field-label map (`perturbedFieldName` / `canonicalFieldName`) used at prompt/schema projection and inverted here, or correct the docs. See F3.
- Pass `unitsHint = (perturbation === 'units')` at `session.ts:1118` and `play.ts:225`, or require an explicit `area_hectares` key and reject out-of-band `acres` values. See F5.
- Label `reordered` display-only in docs. See F7.
