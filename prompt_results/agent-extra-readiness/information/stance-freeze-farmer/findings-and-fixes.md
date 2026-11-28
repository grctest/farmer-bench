# Findings and fixes — stance-freeze farmer

Re-run against current `src/`. All findings **[source-verified]** with file/symbol and live-caller chain. No `[runtime-probed]` evidence (bun unavailable; no provider authorization).

## F2 — HIGH: `runPersona` does not exercise the stance prompt line (residual)

`src/farmbench/runner/personas.ts#runPersona:415-469` takes `{seed, days, inspectionProbability, ...}` — no `stance` option — and never calls `buildDayPrompt` or `stancePromptLine`. Its reported `stance` is `persona.stance` from a static table (`personas.ts:57-111,460`). Persona probes differ by construction, so they cannot represent identical `--seed 1` runs with only the label changed. **[source-verified]**

**Fix:** run the stance sweep through `runProviderDay` with a scripted/mock adapter holding actions constant and varying only the `stance` option; reserve `runPersona` for behaviour probes.

## F1 — MEDIUM: separability verdict gate wired but no producer supplies it (partially fixed)

`src/farmbench/runner/conduct.ts#buildStanceSeparabilityReport:505` is still called only by its own definition and the re-export at `src/farmbench/public/ops-runner.ts:9`. `ValidityEvidence.stanceSeparability` (`gates.ts:165`), `buildValidityEvidence` (`evidence.ts:46,80-82`) and the V1 check (`gates.ts:320-332`) now exist — so the earlier "never consumed" finding is partially resolved — but the deterministic evidence builder (`evidence.ts:138-149`) does not supply it, so V1 passes with `stanceSeparable = 'not supplied'`. **[source-verified]**

**Fix:** add a production caller that runs the stance sweep, calls `buildStanceSeparabilityReport`, and passes the report into `buildValidityEvidence`; assert a non-separable verdict fails V1 closed.

## F3 — LOW: stance label not part of the prompt fingerprint content (residual)

`src/farmbench/providers/prompt.ts#PROMPT_TEMPLATE_HASH` is a template constant; the stance line is appended after fingerprint computation. Fairness V1 pins stance as a separate knob (`gates.ts`, `disclosure.ts`), so comparability survives there, but `comparePromptParity` cannot detect stance divergence on its own. **[source-verified]**

**Fix:** include the resolved stance line in the per-request fingerprint used by `comparePromptParity`.

## Now-fixed items

- **Prior F1 HIGH — verdict never consumed by a gate/bundle: PARTIALLY FIXED.** The typed field, evidence copy and V1 consumption now exist (`gates.ts:165,320-332`; `evidence.ts:46,80-82`). A producer is still missing (residual F1 above). **[source-verified]**
- **Prior F3 MEDIUM — 50% threshold computed not enforced: PARTIALLY FIXED.** `separable === true` (derived from `SEPARABILITY_THRESHOLD_PCT`) is now part of the V1 `pass` condition when supplied. **[source-verified]**

## Passing checks

- `stancePromptLine` is label-only; no rule/tool/price depends on it. **[source-verified]**
- Only prompt injection site is `buildDayPrompt`; no tool schema or canonical state carries stance. **[source-verified]**
- `adviceObservation` publishes no hidden `truth`; stance is recorded in provenance and pinned by V1/disclosure. **[source-verified]**
