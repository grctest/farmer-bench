# Stage 5 - Fail-closed probe (null verifier result)

## Probe design

Deliberately omit an independent verifier result and see whether publication is
blocked. This session did not run a live model provider; the probe is a
source-level trace (source-verified) of the exact branch, per the brief's
constraint that no live provider is invoked.

## Trace: V1 with a null seed-commitment result

1. `evaluatePublicationGate` reads evidence from `--evidence`
   (publish-gate.ts:53-63).
2. `createProductionVerifiers` is called with no `--season-seed` and no
   `FARMBENCH_SEASON_SEED`: `seasonSeedCommitment = null`
   (production-verifiers.ts:82-88).
3. `recomputeCommittedSeedSetHash` returns null (production-verifiers.ts:118).
4. `evaluateFairness` computes `expectedSeedSetHash = null` and
   `commitmentVerified = false` (gates.ts:716-722).
5. With no attempts, `fairnessRecomputationFromAttempts([])` returns null
   (evidence.ts:196), so `fairnessVerified` is false (gates.ts:768-785).
6. V1 `pass` is false, `validityReleaseReport.publishable` is false, and
   `allowed` is false; the reason names V1 (publish-gate.ts:77-93).
7. `productionVerifiersSatisfied` independently returns false for V1 evidence
   with a null commitment (production-verifiers.ts:202-217).

## Trace: V3 with a null archive result

`evaluateArchives` treats a missing verifier as a failure for every archive
(gates.ts:870-871); with no archives supplied it also fails
(gates.ts:881). `productionVerifiersSatisfied` rejects a null or mismatched
archive root (production-verifiers.ts:266-277).

## Verdict

The brief's suspected seam - "`validityReleaseReport` evaluates without
verifiers, so a null verifier result may not fail closed" - is **not
reproduced** on the publication path: the function requires verifiers and the
gates fail closed. The residual issue is that `evaluateValidityGates`'s default
`{}` makes a verifier-free evaluation possible for library callers; its V1/V3/
V6/V7/V9/V13 results still fail, but V2/V4/V5/V8/V10 can pass on self-attested
sections.
