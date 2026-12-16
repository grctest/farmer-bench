# Stage 3 - Verifier wiring

## What the docs promise

`lat.md/validity.md#Independent verifiers`: V1, V3, V9 and V13 fail closed
without verifiers; the release path supplies them from
`src/farmbench/validity/production-verifiers.ts#productionVerifiersSatisfied`.

## Caller chain (source-verified)

- `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`
  (production-verifiers.ts:79) builds `ValidityVerifiers` from operator input:
  seed commitment, archive roots, rules hash, security, coverage, exploits,
  nightly, executed coverage, fairness and dominance.
- Live callers: `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`
  (publish-gate.ts:64) and `scripts/validity-gates.ts` (lines 146, 390, 679).
  `farmbench publish` reaches the first through `src/farmbench/cli.ts:275-306`.
- `validityReleaseReport(evidence, verifiers)` (gates.ts:595) has no default
  for `verifiers`; only `evaluateValidityGates` defaults to `{}` (gates.ts:474).

## Wiring facts that matter

- When `--season-seed` is absent, `seasonSeedCommitment` is null
  (production-verifiers.ts:87). V1 then computes `commitmentVerified = false`
  and `fairnessVerified` requires at least one recomputed model
  (gates.ts:720-785), so V1 fails.
- `collectHarnessEvidence` defaults true, so executed coverage and nightly
  evidence are collected; setting it false makes those hooks return null and the
  dependent gates fail closed (production-verifiers.ts:110-115).
- V5 (`ReferencePolicyEvidence`) and V4 (`GoldenCoverageEvidence`) have **no
  verifier hook** in `ValidityVerifiers`. They can pass from asserted numbers
  alone (ticks=1460, finite NAV, viable=true; six boolean coverage flags).

## Assessment

Verifier wiring is real for the gates that declare hooks. It is absent by
design for V4/V5, and `evaluateValidityGates` remains callable without verifiers
from the public ops surface, which is an advisory-only evaluation path rather
than a publication path.
