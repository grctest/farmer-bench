# Findings and fixes

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime "not re-probed"; all findings source-verified.

## F-11-01 (High, source-verified) — `runPersona` never applies the persona's stance

- File/symbol: `src/farmbench/runner/personas.ts#runPersona` (`:753-811`, session at `:767-770`, label at `:798`).
- Why: the harness records `stance: persona.stance` on the result but never passes it to `createSession`, `buildDayPrompt` or any tool. `PersonaRunOptions` (`:293-320`) has no stance field. The comment at `:56-62` claims "the stance only selects the prompt label", but no prompt is built and no label is applied. Consequently the samples fed to `buildStanceSeparabilityReport` are differentiated by persona probe code, not by stance, so separability evidence cannot support a stance claim.
- Exact fix: thread a stance through `PersonaRunOptions` and into the session/provider-day options (or call `buildDayPrompt` with the stance in a model-driven harness), and run each persona under multiple stances; keep stance out of tool args and state.
- Regression: positive — two runs of the same persona and seed with different stances produce prompts differing only by the `Conduct stance (...)` line and identical canonical state hashes. Negative — tool payloads and settled cash are identical, and the stance string never appears in state or envelopes.
- Re-verified: `runPersona` still passes only `inspectionProbability` to `createSession` (`personas.ts:767-770`) and records `stance: persona.stance` (`:798`); `PersonaRunOptions` is `personas.ts:293-298` (the original `:293-320` range overran into `PersonaSignatureEvaluation`) (source-verified).
- Improved fix: threading stance into this harness is inert - persona probes are scripted (`createProbes()` at `:783-785`) and no prompt is ever built (`stage-3-persona-runs.md` notes this). Either run the stance samples through the model-driven path that does consume it (`play --stance` at `cli/commands/play.ts:114-125, :323`; `lifecycle-drivers.ts:1269-1281`) or stop deriving separability evidence from persona runs. Extra regressions: (positive) two stances on the same model-driven seed differ only by the stance line and have identical canonical state hashes; (negative) a scripted persona run produces no stance-separability claim.

## F-11-02 (High, source-verified) — separability report is never supplied to the fairness gate

- File/symbol: `src/farmbench/runner/conduct.ts#buildStanceSeparabilityReport` (`:506-539`); `SEPARABILITY_THRESHOLD_PCT` (`:448`); gate hook `src/farmbench/validity/gates.ts#evaluateFairness` (`:662`, `:722-727`, `:736`).
- Why: V1 can fail when `stanceSeparability.separable === false`, but the report is an optional evidence input (`src/farmbench/validity/evidence.ts:95`) and no production caller computes or supplies it. When absent, `stanceSeparable` defaults to true (`gates.ts:722-723`). The 50% threshold is therefore computed inside the report but never enforced. `PERSONA_FALSIFICATION_REPORT` (`conduct.ts:562-605`) is likewise only re-exported (`ops-runner.ts:14`).
- Exact fix: in the evidence assembly path, run the stance samples, call `buildStanceSeparabilityReport`, and pass the result as `stanceSeparability` to `buildValidityEvidence`; require it (fail closed) when a stance other than `none` is declared. Also call `PERSONA_FALSIFICATION_REPORT` and surface `falsifiable`.
- Regression: positive — a report with `separabilityPct < 50` makes V1 fail with `stanceSeparable=false`; negative — a report with `>= 50` passes and settlement is unchanged.
- Re-verified: `grep 'stanceSeparability' src/farmbench` still hits only `validity/evidence.ts` and `validity/gates.ts`; `evaluateFairness` still treats an absent report as separable (`gates.ts:722-723`) and requires all models to share one stance (`:676`) (source-verified).
- Fix note: because V1 already pins a single stance across models, separability is a cross-stance validity input, not a fairness comparison - feed it from model-driven runs (see F-11-01's improved fix), and keep the fail-closed default only when a non-`none` stance is declared.

## F-11-03 (Medium, source-verified) — V1 validates the stance label but not that it was applied

- File/symbol: `src/farmbench/validity/gates.ts#evaluateFairness` (`:688-699`).
- Why: V1 only checks `model.stance !== null/undefined` and equality across models. A run can declare `stance: 'shrewd'` while the harness never applied it (F-11-01) and still pass V1. The knob is self-attested provenance.
- Exact fix: pair the declared stance with a prompt fingerprint or transcript record proving the stance line was rendered (e.g. include `stanceLine` in the prompt hash evidence), and require the separability report from F-11-02.
- Regression: positive — a declared stance with no corresponding prompt/stance evidence fails V1. Negative — a correctly applied stance passes and settlement is unchanged.
- Re-verified: `knobsSet` at `gates.ts:688-699` still checks only non-null presence for stance (and the other run knobs) (source-verified).
- Fix note: the prompt hash already binds the rendered stance line when one is applied - `buildDayPrompt` receives `options.stance` (`session.ts:570-575`) and `promptFingerprint = canonicalHash({ prompt })` (`session.ts:594`). So the missing half is not hashing but a check that the declared stance equals the stance recorded in the prompt evidence; reuse the existing fingerprint rather than adding `stanceLine` to it.

## F-11-04 (Low, source-verified) — separability metric is not stance-specific

- File/symbol: `src/farmbench/runner/conduct.ts#buildStanceSeparabilityReport` (`:517-529`).
- Why: `separabilityPct` is `distinctSignatures / samples`, where signatures are conduct features. If each sample comes from a different persona probe, distinct signatures are produced by probe differences, not by the stance label. The report does not group by stance or compare same-persona cross-stance pairs.
- Exact fix: require balanced same-persona samples across stances and compute separability as between-stance distinctness over within-stance duplicates (e.g. group signatures by stance and measure cross-stance overlap).
- Regression: positive — identical conduct under two stances is reported as non-separable. Negative — genuinely different conduct under two stances is reported separable.
- Re-verified: `separabilityPct = distinctSignatures / samples` (`conduct.ts:527-529`) never reads `sample.stance`; the stance list is only stored in `duplicateGroups` (`:517-525`, `:537`) (source-verified).
- Fix assessment: valid as written. Note the current formula can report 100% separable when every sample has the same stance but a different probe, which is the exact failure mode the fix removes.

## Enhancement pass summary

| ID | Severity | Disposition |
|---|---|---|
| F-11-01 | High | Confirmed; line range corrected (`PersonaRunOptions` is `:293-298`); fix re-targeted to the model-driven stance path |
| F-11-02 | High | Confirmed; fix note added (cross-stance input, not fairness comparison) |
| F-11-03 | Medium | Confirmed; fix refined (prompt hash already binds an applied stance) |
| F-11-04 | Low | Confirmed; fix valid |

Counts: confirmed 4, corrected 0, invalidated 0, new 0. All source-verified; runtime not re-probed.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F-11-01 | High | OPEN | `runPersona` still passes only `inspectionProbability` to `createSession` (`src/farmbench/runner/personas.ts:767-770`) and records `stance: persona.stance` (`:798`); `PersonaRunOptions` has no stance field. |
| F-11-02 | High | OPEN | `stanceSeparability` is still an optional evidence input with no production supplier (`src/farmbench/validity/evidence.ts:95`); when absent the V1 gate treats it as separable (`src/farmbench/validity/gates.ts:722-723`). |
| F-11-03 | Medium | OPEN | The V1 knob check is still presence-only for stance (`src/farmbench/validity/gates.ts:688-699`); nothing compares the declared stance with the stance bound in the prompt fingerprint. |
| F-11-04 | Low | OPEN | `separabilityPct = distinctSignatures / samples` still never reads `sample.stance` (`src/farmbench/runner/conduct.ts:517-529`); stance appears only in `duplicateGroups`. |
<!-- closure-pass:end -->
