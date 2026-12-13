# Stage 6 — Verifier

Does an independent verifier recompute roots and fail closed on a canonical mismatch
between profiles?

## What exists

`ValidityVerifiers.verifyProfileParity?: (baselineHash, perturbedHash) => boolean`
(`validity/gates.ts:107-110`) is consumed by `evaluateDisclosure`
(`gates.ts:609-651`) for the V12 gate. If `disclosure.profile` is supplied, a verifier is
required and the hashes must be non-empty; a `false` result fails the gate
(`gates.ts:632-649`). That is a fail-closed *shape* when the evidence is present.

## What is missing

- **No in-repo verifier implementation.** `createProductionVerifiers` supplies seed,
  archive, rules, scoring, security, coverage, exploits, executed-coverage and nightly
  hooks but **not** `verifyProfileParity` (`validity/production-verifiers.ts:107-130`).
- **No evidence producer.** Nothing in `src` constructs `disclosure.profile` with
  `baselineHash`/`perturbedHash` (source scan; `ValidityEvidence.disclosure` is filled by
  caller input at `validity/publish-gate.ts:156`).
- **`requireProfileParity` is never set true** by any caller (`gates.ts:124`, `548`,
  `617`), so absent profile evidence is not even requested.
- The hook receives only two opaque hashes. It cannot normalize out provenance fields
  that legitimately differ between profiles. On the CLI scripted path provenance is
  out-of-band, but a direct `createRun({perturbationProfile})` writes it into hashed
  `runConfig` (`engine/facade.ts:163-165`), so a naive whole-state hash would differ for a
  reason unrelated to translation.

## Assessment

`lat.md/validity.md#Independent verifiers` describes `verifyProfileParity` as optional and
says V1/V3/V9/V13 fail closed without verifiers. V12 profile parity is not among the
fail-closed set in practice: it is an unused hook. The claimed independent recomputation
between baseline and renamed profiles does not exist in the repository.

## Fix

Implement `verifyProfileParity` in `production-verifiers.ts` by replaying the recorded
canonical call script at both profiles and comparing normalized state roots (excluding
out-of-band provenance), then have the season emit `disclosure.profile` hashes. Set
`requireProfileParity` for release gates.

**Runtime not re-probed.**
