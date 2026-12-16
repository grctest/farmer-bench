# Stage 6 - Version binding

## How a version change alters the sealed identity

**source-verified:** `SCORING_POLICY_VERSION` is the `version` field inside
`SCORING_POLICY_HASH` (scoring.ts:1120-1122). Changing the version string
changes the digest, which changes `provenance.scoringHash`
(results.ts:568/668), which changes
`resultProvenanceFingerprint` (results.ts:595-599), which invalidates every
sealed record and every V1 scoring-hash binding
(`evaluateFairness`'s `scoringBound`, gates.ts:752-756, against
`production-verifiers.ts:104`).

No runtime knob is involved: the constant is read at module load and there is
no haircut/rate argument on any tool that could override it. This is the
correct way to probe identity - edit the policy source in a scratch copy, as the
brief says, not a live knob.

## What the version does not bind

- `outcomeBasis` and `qualityBasis` are literals duplicated from behaviour, as
  noted in stage 3. A behavioural edit that does not update the literal leaves
  the version and hash unchanged.
- A haircut edit changes the hash automatically (the table is included), but
  the version string is not required to change, so the digest differs while
  `SCORING_POLICY_VERSION` still reads `farmbench-scoring-v3`. Consumers that
  key on the version string rather than the hash would miss it.

## Fix

Make the version bump a gate: assert that a changed haircut table or outcome
rule requires a new `SCORING_POLICY_VERSION`, e.g. by committing a
`{version, hash}` pair and rejecting a hash mismatch under an unchanged
version.
