# 07 · Gate evaluation: `ValidityGateId` and `evaluateSecurity`

## What the docs say

`lat.md/validity.md#Publication gates` (line 9): ten gates V1-V9 and V13 cover
security among other things; V10-V12 are conditional.
`lat.md/validity.md#Independent verifiers` (lines 65-69): gates accept
verifiers so evidence is recomputed; V9 fails closed without one.

## What the code does

- `ValidityGateId` includes `'V9'` (`src/farmbench/validity/gates.ts:25-38`);
  `GATE_NAMES.V9 = 'Tool-boundary security'` (`gates.ts:317`);
  `MANDATORY_GATE_IDS` includes V9 (`gates.ts:325-336`);
  `STRICT_RELEASE_GATE_IDS` includes V9 (`gates.ts:340-354`).
- `evaluateValidityGates` (`gates.ts:478-603`) emits V9 always: missing evidence
  → `missing()` (`gates.ts:560-565`).
- `evaluateSecurity` (`gates.ts:1072-1095`):

```
clean(report) = report.declaredToolsOnly === true
             && report.forbiddenCapabilities.length === 0
             && report.exposedSecrets.length === 0
recomputed = verifySecurity === undefined ? null : verifySecurity()
verified   = recomputed !== null && clean(recomputed)
pass       = clean(security) && verified
```

Note there is **no equality check** between the submitted report and the
recomputed one. The gate requires both to be independently clean; it does not
require that they agree on which tools or secrets they saw (contrast V6, which
compares `total`/`passed`/`confirmedScoreBreaking` between evidence and
recomputation in `productionVerifiersSatisfied`,
`src/farmbench/validity/production-verifiers.ts:251-266`).

`productionVerifiersSatisfied` adds a second check: when `evidence.v9` exists,
`production.results.security?.pass` must be true
(`production-verifiers.ts:239-241`).

## What works

- V9 is a first-class gate, named, mandatory, and part of the strict profile.
- A missing V9 section fails; a missing verifier fails; a verifier returning
  `null` fails (`gates.ts:1088-1090`).
- A dirty submitted report fails even if the verifier is clean (`clean(security)`).
- A dirty recomputed report fails even if the submitted one is clean.
- `validityReleaseReport` requires every result to pass (`gates.ts:609-617`),
  and `evaluatePublicationGate` also requires `productionVerifiersSatisfied`
  (`src/farmbench/validity/publish-gate.ts:91-102`).

## What is broken or missing

1. **The only reachable failure modes are the heuristic probes.** Since the
   boundary is tautological (H-2) and the secret scan is empty (H-1), the
   recomputation can only be dirty if `capabilityMatrix()` flags a tool by
   regex (`capabilities.ts:42-98`). The gate can therefore fail a release for a
   wording false positive (e.g. a future tool description containing "shell")
   but cannot fail for an actual undeclared tool or a leaked credential.
2. **Stub acceptance** (H-3): as long as the recomputation is clean - which it
   is by default - any clean submitted report passes, including one typed by
   hand. `security` has no `source` field to tell them apart
   (`gates.ts:225-229`).
3. **No field-level binding.** A submitted report that claims
   `forbiddenCapabilities: []` while the verifier saw a forbidden capability is
   caught (verifier not clean); but a submitted report that understates an
   empty verifier result is not caught because the verifier has nothing to
   compare to. There is no check that `security.exposedSecrets` equals
   `recomputed.exposedSecrets`.
4. **V12 has no verifier at all** (H-4), so it fails the "recomputed, not
   trusted" standard the same doc states for V9.

## Fixes

- Extend `evaluateSecurity` to require equality between the submitted and
  recomputed reports on every field (including tool lists once added), not just
  dual cleanliness.
- Give `SecurityGateEvidence` a `source` discriminator and reject
  `source: 'supplied'` without a full match (see 05).
- Add the disclosure verifier and make V12 mandatory or always emitted (see 06).
- Consider promoting the heuristic probe results to *reasons* rather than the sole gate: a probe failure should name the tool and be reviewable, not block anonymously.
