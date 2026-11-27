# Step 3 — Verifier recomputation

**Source-verified**:

- `src/farmbench/validity/gates.ts#ValidityVerifiers` (lines 93-100) declares optional `recomputeCommittedSeedSetHash` and `verifyArchive`.
- `#evaluateFairness` (lines 275-328) sets `commitmentVerified = recomputed !== null && recomputed === evidence.committedSeedSetHash`; missing verifier → `pass: false` (line 301-303, 316-321).
- `#evaluateArchives` (lines 374-407) marks an archive failed when `verifyArchive === undefined` (line 388), when verification returns null/checksum invalid, or when the returned root is empty or differs from the submitted root.
- `#missing()` (lines 522-524) returns `pass: false` for absent evidence sections.
- `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` recomputes the seed commitment from the operator-held seed and each archive root with `verifyRunArchiveManifest` + a fresh read of `archive.json` (lines 33-88) — it never trusts saved flags.
- `#productionVerifiersSatisfied` (lines 91-115) returns false if any commitment is null/unmatched or any archive root is missing/mismatched.
- `runner/results.ts#verifySealedRunResultRecord` recomputes `resultProvenanceFingerprint` and checks provider/model agreement (lines 593-634).

**Runtime probe** (fixed seed, in-memory):

```
V3 with NO verifier: {"id":"V3","name":"Archive integrity and reporting","pass":false,
  "evidence":"failed archives (verifier missing): r1"}
```

This contradicts any suspicion that `if (verifyArchive === undefined) return true;` (gates.ts:388) means "pass": inside `archives.filter(...)`, `true` means the archive is *failed*. The gate fails closed, matching `lat.md/validity.md#Independent verifiers`.

## Remaining nuance

`verifySealedRunResultRecord` recomputes the **provenance** fingerprint and provider/model binding but not the score itself; `sealed.score` is schema-validated and taken from `record.score` at `createSealedRunResultRecord:758`. Independent score recomputation is a separate concern handled by methodology checks (`validity/methodology.ts`), not by this seal. No false "recomputed score" claim is made in the docs reviewed.

## Verdict

Independent recomputation is **source-verified and runtime-probed**. No fix proposed.
