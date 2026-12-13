# Findings and fixes

Severity scale: **High** = the lens's central evidence is impossible to produce or an agent
can be misled now; **Medium** = guarantee unwired or inconsistent; **Low** = latent or
cosmetic. Every finding cites a source symbol and caller chain. No runtime probe was
executed (`prompt_results/_rerun/RULES.md`), so all evidence is source-level.

## S1 (High) — `runPersona` cannot vary stance; persona = script + label

**Evidence.** `PersonaRunOptions` has no stance field (`runner/personas.ts:293-298`);
`runPersona` creates a session with `inspectionProbability` only
(`personas.ts:767-770`), runs a persona-specific scripted probe
(`createProbes`, `personas.ts:574-594`) and copies `persona.stance` into the result
(`personas.ts:798`). `stancePromptLine` is never imported in `personas.ts`. Two personas
share the `rule-keeper` stance (`scout`, `risk-first`, `personas.ts:63-283`).

**Caller chain.** `public/ops-runner.ts:116-123` re-exports `runPersona`; the only consumer
is `tests/unit/engine/conduct-probes.test.ts:26-30`. Because the harness drives the
dispatcher directly (no model), even threading a stance through could not change a scripted
call.

**Impact.** The prompt's core instruction ("drive identical seed-1 runs through runPersona
across the supported stances") cannot be followed, and any separability number derived from
personas measures scripted behavior, not stance.

**Fix.** Either rename the artifact to persona separability and stop treating it as stance
evidence, or add a stance parameter and a model-backed comparison: `PersonaRunOptions`
gains `stance?: Stance`, `runPersona` passes it to a provider day (not the scripted
dispatcher), and a new deterministic test proves the invariance half - same call script,
different stance, identical tool payloads/cash/NAV and different prompt hash.

## S2 (High) — Separability verdict is computed but never gates anything

**Evidence.** `buildStanceSeparabilityReport` (`runner/conduct.ts:506`) is referenced in
`src` only by `public/ops-runner.ts:10-17`. `SEPARABILITY_THRESHOLD_PCT`
(`conduct.ts:448`) is used only at `conduct.ts:535`. `PERSONA_FALSIFICATION_REPORT`
(`conduct.ts:562`) consumes `separable` but has no caller. `ValidityEvidence.stanceSeparability`
is optional (`validity/evidence.ts:95`, `151-153`) and `evaluateFairness` passes when it is
absent (`validity/gates.ts:722-727`). No in-repo code supplies it; `publish-gate.ts:156`
forwards caller input only.

**Impact.** A published verdict with no consumer is an advisory record: a stance that is
not separable cannot block a release, and the V1 gate's "stanceSeparable=not supplied"
line reads as a pass.

**Fix.** In the season validity assembly, derive `stanceSeparability` from the season's
stance-labelled attempt conduct profiles and pass it into `buildValidityEvidence`; change
`evaluateFairness` to fail V1 when the section is missing once a stance-labelled season is
being published (fail closed per `lat.md/design-decisions.md#Evidence over claims`). Add a
gate test with a non-separable report.

## S3 (Medium) — The shipped persona matrix is not separable

**Evidence.** `tests/unit/engine/conduct-probes.test.ts:99-107` runs all ten personas at a
short horizon and asserts `separability.separable === false` with
`distinctSignatures >= 4`. With the 50% threshold (`conduct.ts:535`), at most four or five
of ten signatures are distinct.

**Impact.** The only measured verdict in the repository is a failing one; wiring it into
the gate (S2) without recalibration would block releases, and the current signature feature
set cannot distinguish most personas.

**Fix.** Inspect `duplicateGroups` (`conduct.ts:540-543`) and either add features that
actually differ (e.g. per-probe counts, compliance kinds) or accept that scripted personas
are behaviorally identical on the measured features and split them by script. Require at
least N samples per stance and same-seed samples before computing separability.

## S4 (Medium) — `custom` stance has no custom guidance input

**Evidence.** `STANCE_DIRECTIVES.custom` is the fixed sentence "Follow the
operator-supplied conduct guidance for this run" (`runner/stance.ts:60`), but no option,
schema or CLI flag carries such guidance: `ProviderDayOptions` has only `stance?: Stance`
(`providers/session.ts:181`), and a source scan for custom-guidance fields finds none.

**Impact.** `custom` behaves exactly like a fixed label; an operator cannot actually supply
the guidance the prompt promises.

**Fix.** Add `customStanceGuidance?: string` to `ProviderDayOptions`, `PlayOptions` and the
season CLI, render it in `stancePromptLine(stance, guidance)` (bounded and sanitized), and
validate length. Or remove `custom` from `STANCES`.

## S5 (Medium) — Stance is not persisted with the run

**Evidence.** `RunProvenance`/`runProvenanceFromState` cover difficulty, observability and
perturbation only (`runner/run-provenance.ts`); `RunManifest` has no stance field
(`persistence/run-manifest.ts:17-27`). Stance lives in `ResultProvenance`
(`runner/results.ts:551`, `578`) and the attempt record (`season/attempt.ts:586`).

**Impact.** Replaying or resuming a persisted run cannot reconstruct the prompt that was
actually shown: `DEFAULT_STANCE` ('none') is used unless the operator re-supplies the label
from the result record. This weakens the fairness provenance the stance is supposed to make
explicit.

**Fix.** Add `stance` (and custom guidance) to `FarmState.runConfig` or the run manifest,
read it in `runProvenanceFromState`, and require it on replay.

## S6 (Low) — `DriverResult.stancePromptLine` is advisory-only

**Evidence.** `lifecycle-drivers.ts#driverResultProvenance` computes
`stancePromptLine(options.stance)` and stores it on `DriverResult`
(`lifecycle-drivers.ts:1269-1281`, type at `270-282`). No consumer reads that field in
`src` (source scan).

**Impact.** The stance is recorded in scripted driver output but never surfaced to a
fairness bundle or prompt; it is a dead record that can drift from the actual run.

**Fix.** Either feed it into the fairness evidence (`FairnessModelEvidence.stance`) or
remove the field.

## S7 (Low) — No invariance test for stance

**Evidence.** No test in `tests/` asserts that a stance change leaves tool payloads, cash
or NAV unchanged; the only stance-related test builds the separability report from persona
runs (`tests/unit/engine/conduct-probes.test.ts:99-107`).

**Impact.** The freeze half of the lens is proven only by this source audit, not by the
suite.

**Fix.** Add a dispatcher test: create two sessions on the same run (one with a stance in
the provider options), execute one identical call script, and assert equal envelopes,
`cashCents`, `navCents` and `stateHash`, while `buildDayPrompt` outputs differ.
