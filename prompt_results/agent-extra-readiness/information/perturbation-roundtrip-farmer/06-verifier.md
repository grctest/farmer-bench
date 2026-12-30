# Stage 6 — Verifier

**Question:** does an independent verifier recompute roots and fail closed on a
canonical mismatch between profiles?

## What the contract says

`lat.md/validity.md#Independent verifiers`:

> `ValidityVerifiers` supplies an independent seed-commitment recomputation,
> archive verifier and optional `verifyProfileParity` for
> baseline-versus-renamed canonical hashes.

The doc further says gates recompute evidence rather than trusting a reported
result and that missing verifier results fail closed. `lat.md/validity.md`
(publication and validity) repeats that V12 is evaluated when disclosure
evidence is present and that the optional profile-parity verifier is recomputed.

## What the type and gate do

- `src/farmbench/validity/gates.ts#ValidityVerifiers` (lines 145–160) declares:

```ts
readonly verifyProfileParity?: (
  baselineHash: string,
  perturbedHash: string,
) => boolean;
```

- `evaluateValidityGates` (lines 683–692) passes
  `verifiers.verifyProfileParity` and `verifiers.requireProfileParity` to
  `evaluateDisclosure`.
- `evaluateDisclosure` (lines 771–809):
  - defaults `requireProfileParity = true`, so a missing profile is a failure;
  - when `disclosure.profile` is present, calls
    `verifyProfileParity(baselineHash, perturbedHash)` and passes only when it
    returns `true`;
  - fails closed with `profileParity=verifier missing` when no hook is supplied.

## What is broken

### H1 — production verifiers never supply `verifyProfileParity`

`createProductionVerifiers` (`src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`,
lines 166–187) builds a `ValidityVerifiers` object with
`recomputeCommittedSeedSetHash`, `verifyArchive`, `recomputeCommittedRulesHash`,
`recomputeCommittedScoringHash`, `verifySecurity`, `verifyCoverage`,
`verifyExploits`, `verifyNightly`, `verifyExecutedCoverage`, `verifyFairness`,
`verifyDominance`, `verifyOperatorEvidence` and `verifyReference`.

It never supplies `verifyProfileParity` or `requireProfileParity`.
A repository-wide search finds no implementation of `verifyProfileParity`
outside the gate call site (`src/farmbench/validity/gates.ts`) and no test for
it. The only way to satisfy the gate is for an external caller to pass an
ad-hoc closure; the production/ship path cannot.

There is also no producer for `ValidityEvidence.disclosure.profile`:
no function in `src/` constructs the `{ baselineHash, perturbedHash }` object,
and the season evidence collector does not emit one. So the documented
"baseline-versus-renamed canonical hashes" check has neither inputs nor a
verifier in production.

**Fix:** implement a production `verifyProfileParity` that independently
recomputes or re-reads both profile runs and compares `stateHash`;
populate `disclosure.profile` in the season/validity evidence collector; fail
closed when either hash is unavailable.

### H1 — `memoizeVerifiers` discards verifier arguments

`memoizeVerifiers` (`src/farmbench/validity/gates.ts`, lines 545–562) wraps
**every** function-valued hook in a zero-argument closure:

```ts
memoized[key] = () => {
  if (!computed) {
    result = (value as () => unknown)();
    computed = true;
  }
  return result;
};
```

That is correct for zero-argument hooks such as `recomputeCommittedSeedSetHash`,
but `verifyProfileParity` takes two arguments and `verifyArchive` takes a
`runId`. The wrapper calls the original with no arguments.

`probes/probe-04-profile-parity-gate.seed1.out` shows the result:

```json
"mismatchHashes": {
  "pass": true,
  "evidence": "seedDisclosure=true; parity=true; compared=1; profileParity=verified",
  "received": [null, null]
}
```

The supplied verifier was `(a, b) => a === b`, the input hashes were
`h-base` and `h-other`, and V12 nevertheless passed because both arguments
arrived as `undefined`. This means even a correctly supplied parity verifier
cannot see the compared hashes, and a naive `a === b` checker silently passes
a mismatch.

The same wrapper breaks `verifyArchive(runId)`: `evaluateArchives`
(`gates.ts`, line 1012) calls `verifyArchive(archive.runId)`, which receives
`undefined`; `productionVerifiers.verifyArchive` then indexes
`archiveRoots[undefined]` and returns `null`. Existing tests hide this because
they pass zero-argument stubs (`tests/unit/validity/validity-gates.test.ts`,
lines 156–166).

**Fix:** memoize only hooks whose arity is zero, or key the cache by the
arguments (for `verifyArchive` key by `runId`; for `verifyProfileParity` key by
the pair of hashes). Do not wrap argument-taking hooks in a zero-arg closure.

### What still works

- With a valid disclosure input, V12 fails closed when no verifier is supplied
  (`profileParity=verifier missing`, probe 4).
- If an external caller supplies a boolean result (ignoring the arguments) the
  gate distinguishes `verified` from `mismatch` textually, as seen in probe 4.
- The gate's `requireProfileParity` default of `true` prevents an omitted
  profile from passing silently.

## Missing test coverage

There is no test in `tests/` for `verifyProfileParity`, `requireProfileParity`,
a mismatch hash, or the argument-passing behavior of `memoizeVerifiers`.
`tests/unit/validity/validity-gates.test.ts` covers archive and fairness hooks
with zero-argument stubs only.

## Verdict for this stage

**FAIL (H1).** The gate fails closed when a verifier is missing, but the
production verifier layer neither supplies the profile-parity verifier nor
passes its arguments correctly. The documented independent profile-parity
recomputation does not work end to end.
