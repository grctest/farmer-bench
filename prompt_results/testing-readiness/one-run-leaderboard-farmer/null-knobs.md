# Null knobs fail closed

**Verdict: GUARDED.** All five fairness knobs must be non-null and the seed-set commitment must be independently recomputed for V1 to pass.

## Design intent

[[lat.md/validity.md#Publication gates]]: "V1 requires the committed seed-set hash to be independently recomputed and all five run knobs (inspection probability, stance, difficulty, observability, perturbation) non-null." [[lat.md/design-decisions.md#Evidence over claims]]: a missing evidence section fails closed.

## Source trace (source-verified)

- `src/farmbench/validity/gates.ts:52-56` `FairnessEvidence` declares `inspectionProbability`, `stance`, `difficulty`, `observability`, `perturbation` as `number | null` / `string | null`.
- `src/farmbench/validity/gates.ts:275-326` `evaluateFairness(evidence, models, recomputeCommittedSeedSetHash)`: requires a non-empty commitment, calls the verifier (`:299`), requires `expectedSeedSetHash !== null` and equality with the commitment (`:302`), and requires each of the five knobs `!== null` (`:305-313`). `:326` emits evidence text naming `commitmentVerified` and whether the verifier was missing.
- `src/farmbench/validity/gates.ts:92-99` `ValidityVerifiers.recomputeCommittedSeedSetHash` is optional in the input type, but a missing verifier makes `expectedSeedSetHash` null and fails the gate.
- `src/farmbench/validity/gates.ts:188-212` `evaluateValidityGates` evaluates V1 through this path; `:250-256` `validityReleaseReport` sets `publishable = results.every(pass)`.

## Observed state changes / rejection codes (source-derived)

- All-null knobs → V1 fails with a named gate result; publication is refused even if every other gate passes.
- Missing seed-set verifier → V1 fails with `commitmentVerified=false` and a `verifier missing` detail in the evidence string.
- No state mutation; the result is carried in `ValidityGateResult.evidence`.

## Assessment

Pass. No finding.
