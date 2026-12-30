# Stage 7 — Fairness bundle

**Question:** does the stance label and separability verdict land in published
fairness evidence?

## Source trace

**Stance label — present in per-attempt fairness inputs.**
- `src/farmbench/season/orchestration.ts#AttemptManifest.stance` (line 100),
  filled in `season/attempt.ts` (lines 279, 352, 404, 671) from
  `options.stance ?? DEFAULT_STANCE`.
- `src/farmbench/runner/results.ts#ResultProvenanceSchema` has optional
  `stance`; `buildAttemptProvenance` (attempt.ts line 404) stamps it.
- `src/farmbench/validity/evidence.ts#fairnessRecomputationFromAttempts` (line
  199) reads `attempt.stance` into each recomputed model (line 214); a
  disagreement within a model becomes `null` (fail-closed).
- `src/farmbench/validity/gates.ts#evaluateFairness` compares `model.stance`
  across models (line 836) and requires it non-null (lines 851–852).
- `src/farmbench/validity/disclosure.ts#assertFairnessSettings` compares stance
  (line 248); `validity/publish-gate.ts#fairnessAttemptFromEntry` reads it (line
  582); `season/reports.ts#adapterIdentity` includes it in the leaderboard
  drift hash (line 285).

**Separability verdict — not produced, not published.**
- `src/farmbench/validity/evidence.ts#ValidityEvidenceInput.stanceSeparability`
  (line 104) is optional and passed through by `buildValidityEvidence` only if
  the caller supplies it (lines 161–163).
- `collectAutomatedValidityEvidence` (line 471) never sets it. In
  `probe-07` the automated evidence object contains only `catalogProvenance`.
- `season/cli.ts` builds the release report from `supplied` evidence plus
  `v3`/`v6`/`v7` only (`season/cli.ts` ~lines 302–330); it never creates V1 or
  separability. `scripts/validity-gates.ts` likewise supplies no V1/separability.
- `public/ops-runner.ts` re-exports `buildStanceSeparabilityReport` (line 11)
  and `runPersona` (line 122), and `public/ops-validity.ts` re-exports
  `buildValidityEvidence` / `evaluateValidityGates`, but **no function glues
  them together**. `fairnessRecomputationFromAttempts` is not re-exported by the
  public validity facet at all.
- V1 hard-gates on the verdict: `gates.ts` line 882–887 computes
  `stanceSeparable = stanceSeparability !== undefined && separable === true`
  and includes it in `pass` (line 941).

## Runtime evidence (seed 1)

`probes/probe-07-fairness-bundle.seed1.out`:

- `automatedEvidenceKeys: ["catalogProvenance"]`,
  `automatedHasStanceSeparability: false`.
- V1 with no separability section: `pass: false`, evidence
  `stanceSeparable=not supplied`.
- V1 with a non-separable report (`separable: false`): `pass: false`,
  `stanceSeparable=false`.
- V1 with a separable report (`separable: true`): `pass: true` — proving the
  gate is real once supplied.
- `fairnessRecomputationFromAttempts` keeps a shared stance
  (`stance: "rule-keeper"`) and nulls a split one (`stance: null`).

## What works

- The stance label is pinned and recomputed in the per-attempt fairness path.
- V1 fails closed without a separability verdict.

## What is missing / broken

- There is no `stanceSeparability` producer anywhere in production, so V1 fails
  closed on every automated release path. A verifier cannot read a separability
  verdict from any run artifact.
- The only path that passes V1 is an operator hand-writing a JSON `--evidence`
  object with a `v1.models` array and a `stanceSeparability` section; no code
  generates `FairnessModelEvidence` either (`startStateHash`, `promptHash`,
  `rulesHash`, `toolsHash`, `settingsHash` have no producer).
- Public ops surface exposes both halves but no bundle assembler.

## Fix

- Add `collectStanceSeparabilityEvidence({ seed, days, stances })` in
  `validity/evidence.ts` (or a new `validity/stance-fairness.ts`) that runs the
  freeze probe and returns a `StanceSeparabilityReport`, and include it in
  `collectAutomatedValidityEvidence` and the season release report.
- Add a `fairnessBundleFromSeason(manifests, separability)` helper that builds
  `v1.models` (start state/prompt/rules/tools/settings hashes from the
  manifests) plus `stanceSeparability`, and re-export it from
  `public/ops-validity.ts`.
- Add a test that runs a 2-model season manifest through the bundle and asserts
  V1 `pass: true` with `stanceSeparable=true`.

**Evidence class:** runtime-probed (seed 1) + source-verified.

