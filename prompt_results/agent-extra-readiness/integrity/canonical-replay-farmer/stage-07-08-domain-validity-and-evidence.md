# Stages 7-8 - Domain-validity gap and evidence

Lens: can a hash-valid but domain-invalid state still pass verification, and what does the
evidence settle?

## Stage 7 - Domain-validity gap

**The suspected seam.** `verifyRunManifest` might only compare hashes.

**Reality.** It calls `assertStateInvariants(state)` first and maps invariant errors to
`false` (`run-manifest.ts:77-94`). Snapshot reads also run invariants after the hash check
(`snapshot-storage.ts:344-350`). So a state that is hash-consistent with the manifest but
domain-invalid is rejected.

**Test isolation gap (CR-05).** `tests/unit/persistence/run-manifest.test.ts:30-36` tampers by
setting `finance.cashCents = 0`, which both breaks invariants and changes the canonical hash. If
the invariant call were deleted, the hash check would still return `false`, so the test cannot
detect that regression. No test constructs a hash-valid/domain-invalid state.

**Verdict.** The branch exists and works; only its test isolation is missing.

## Stage 8 - Evidence and settlement

**Evidence classes used.**

- source-verified: hash call graph, manifest verification, replay frame construction;
- committed-artifact: manifest test, canonical property tests
  (`tests/property/engine/state-canonical.test.ts`), replay cursor tests.

**What settles.** Canonical hashing is single-sourced and deterministic; `stateHash` delegates;
replay frames come from hash-verified snapshots and are ordered deterministically; manifest
verification checks domain validity plus hash plus provenance; archives are verified by rebuild.

**What does not settle.** Byte-for-byte manifest reproducibility (CR-04), a bankrupt-frame NAV
basis in replay diffs (CR-01), the domain-validity test (CR-05), and one duplicate/one dead
canonical helper (CR-03, CR-02). No finding shows a divergent hash path.

**Runtime not re-probed.** No fixed-seed season was run in this re-run.
