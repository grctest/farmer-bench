# Findings and fixes — stance-freeze farmer

All findings **[source-verified]** with file/symbol and live-caller chain. No runtime probe (`bun` unavailable; no provider authorization).

## F1 — HIGH: `buildStanceSeparabilityReport` verdict is never consumed by a gate or published bundle

`src/farmbench/runner/conduct.ts#buildStanceSeparabilityReport:505-538` computes `separabilityPct` and `separable` from `ConductSample[]`. Direct search across `src/` finds its only production reference is the re-export in `src/farmbench/public/ops-runner.ts:9`; `src/farmbench/validity/gates.ts#ValidityEvidence` has no stance-separability field, and no gate reads `separable`. This is exactly the suspected "only re-exported and tested" seam — confirmed.

**Fix:** add `stanceSeparability?: StanceSeparabilityReport` to `ValidityEvidence` (`gates.ts`), populate it in `src/farmbench/validity/evidence.ts`, and make V1 fail closed when `separable !== true`.

## F2 — HIGH: `runPersona` does not exercise the stance prompt line

`src/farmbench/runner/personas.ts#runPersona:415-469` takes `{seed, days, inspectionProbability, ...}` — no `stance` option — and never calls `buildDayPrompt` or `stancePromptLine`. Its reported `stance` is `persona.stance` from the static table (`personas.ts:57-111`, returned at 460). Persona probes differ by construction (`personas.ts:400-411`), so they cannot represent "identical `--seed 1` runs with only the label changed". The prompt-only label lives solely at `src/farmbench/providers/prompt.ts:396,455`.

**Fix:** run the stance sweep through `runProviderDay` with a scripted/mock adapter holding actions constant, varying only the `stance` option; reserve `runPersona` for behaviour probes and document that distinction.

## F3 — MEDIUM: 50% separability threshold is computed, not enforced

`src/farmbench/runner/conduct.ts#SEPARABILITY_THRESHOLD_PCT:447` is used only inside `buildStanceSeparabilityReport` at line 534 (`separable: separabilityPct >= ...`). No gate rejects a run whose separability is below the threshold.

**Fix:** enforce it in the V1/fairness gate alongside the stance-knob pinning already at `src/farmbench/validity/gates.ts:292,307`.

## F4 — LOW: stance label is not part of the prompt fingerprint content

`src/farmbench/providers/prompt.ts#PROMPT_TEMPLATE_HASH` is a template constant; the stance line is appended at line 455 after fingerprint computation. Fairness V1 pins `stance` as a separate knob (`gates.ts:292,307`), so comparability is preserved there, but a transcript-level fingerprint comparison cannot detect stance divergence on its own.

**Fix:** include the resolved stance line in the per-request fingerprint used by `comparePromptParity`.

## Passing checks (source-verified)

- `stancePromptLine` (`stance.ts:68-72`) is label-only and returns `null` for the default `none`; no rules/tools/prices depend on it.
- Its only prompt injection site is `buildDayPrompt` (`prompt.ts:396,455`); no tool schema or canonical state carries stance.
- `adviceObservation` (`info-network.ts:315-354`) publishes no hidden `truth` field on any advice path.
- Stance is recorded in provenance (`results.ts:191,564`) and pinned by V1/disclosure (`gates.ts:292,307`; `disclosure.ts:115,142`).
