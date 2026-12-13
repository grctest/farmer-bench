# Stage 4 — Separability evidence

Does `buildStanceSeparabilityReport` produce a measured separability verdict, not a prose
claim?

**It computes a number, but nothing live consumes it and the shipped matrix fails it.**

## What it computes

`buildStanceSeparabilityReport(samples)` (`runner/conduct.ts:506-545`) requires at least two
`ConductSample`s, computes the spread of 18 conduct features, groups samples by an exact
JSON signature, and returns
`separabilityPct = round(100 * distinctSignatures / samples)`,
`separable = separabilityPct >= SEPARABILITY_THRESHOLD_PCT` (50). It is a real computation
over real conduct profiles (`deriveConductProfile`), not a prose assertion.

## Weaknesses

- **No live caller.** In `src/`, the only references are its definition and the
  `public/ops-runner.ts` re-export (lines 10-17). The only caller is
  `tests/unit/engine/conduct-probes.test.ts:99`. `PERSONA_FALSIFICATION_REPORT`
  (`conduct.ts:562-600`), which consumes `separable`, is likewise only re-exported.
- **The threshold is not a gate.** `SEPARABILITY_THRESHOLD_PCT` is read only inside the
  report (`conduct.ts:535`). The one downstream gate,
  `validity/gates.ts#evaluateFairness`, treats an absent report as passing:
  `stanceSeparability === undefined || stanceSeparability.separable === true`
  (`gates.ts:722-727`). No in-repo caller supplies `stanceSeparability` to
  `buildValidityEvidence` (`validity/evidence.ts:95`, `151-153`; the only assembly is
  `validity/publish-gate.ts:156` from caller input).
- **The shipped matrix is not separable.** The repository's own test asserts
  `separability.separable` is `false` with `distinctSignatures >= 4` for ten persona runs
  (`tests/unit/engine/conduct-probes.test.ts:105-107`). So the verdict, if wired in, would
  fail V1.
- **The sample floor is two.** Two different signatures give 100% and `separable: true`
  (`conduct.ts:509-511`, `535`), so the threshold has no statistical meaning at small n.
- **It measures persona scripts, not stances.** Samples are keyed by `stance` but produced
  by persona-specific action scripts; the function cannot attribute a signature difference
  to the stance label (see 03-persona-runs.md). Its docstring even says "on the same
  world", but nothing checks that samples share a seed or world.

## Fix direction

Wire a producer into the season/validity path, require a minimum sample count per stance,
and compute signatures within one world (same seed, same script) across stances. Until
then the verdict is an advisory computation, not fairness evidence.

**Runtime not re-probed.**
