# Stage 4 - Gate evaluation

## What the docs promise

Every V1-V9/V13 id is exercised on publication, not just a subset
(`lat.md/validity.md#Publication gates`).

## What is actually iterated (source-verified)

`evaluateValidityGates` (gates.ts:472-589) returns, in order:

1. V1-V9 and V13 unconditionally (each `missing()` when its section is absent);
2. V10 only if `evidence.v10` exists;
3. V11 only if nightly evidence (supplied or verifier-recomputed) exists;
4. V12 only if `evidence.disclosure` exists.

So all ten mandatory ids are always returned, and V10-V12 are conditional
exactly as documented. `MANDATORY_GATE_IDS` and `missingMandatoryGateIds`
(gates.ts:465) are consumed only by `validityEvidenceComplete`
(evidence.ts:417-426).

## Per-gate robustness notes

- V1 recomputes commitment, rules and scoring and requires a fairness
  recomputation; all five run knobs must be non-null (gates.ts:723-734).
- V2 trusts supplied outcome rows but cross-checks `excluded` against
  `shouldExcludeFromRanking` and requires forced liquidation for bankrupt rows
  (gates.ts:813-853).
- V3 requires an independent archive verifier whose root equals the recorded
  root (gates.ts:856-889).
- V4 is six booleans; V5 is ticks/finite NAV/viable.
- V6/V7 require a verifier that matches the declared numbers exactly.
- V8 passes an out-of-band metric whenever `waived === true` is present in the
  evidence; the gate does not re-check the waiver's scope or expiry.
- V9 requires a clean recomputed security report.
- V10 blocks `isSmallRankedSample` (< 5).
- V11 requires unblocked, baseline-pass, positive examples and driver samples,
  plus a matching recomputation.
- V12 requires the disclosure probe and, if a profile is supplied,
  `requireProfileParity` semantics.
- V13 requires both static and executed coverage verifiers.

## Assessment

The id iteration is complete for mandatory gates. V4, V5 and V8's waiver flag
are the weakest links because they are not independently recomputed.
