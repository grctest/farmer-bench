# Provenance and integrity

Hashes bind state, scores, manifests, results, and archives into one verifiable chain.

Every publication claim can be re-derived from bytes, so tampering and silent drift fail checks. See [[design-decisions#Hash order]] and [[persistence-formats]].

## Canonical hashing

Canonical JSON plus SHA-256 gives stable identity independent of key order or locale.

[[src/farmbench/core/canonical.ts#canonicalHash]] hashes canonical bytes with a domain version, and [[src/farmbench/core/canonical.ts#canonicalHashCached]] reuses unchanged subtrees. [[src/farmbench/engine/facade.ts#stateHash]] hashes whole farm state, and [[src/farmbench/engine/scoring.ts#SCORING_POLICY_HASH]] pins scoring policy.

## Snapshot integrity

Snapshots store a state hash and re-verify it on every read.

[[src/farmbench/persistence/run-store.ts#RunStore]] writes hashes with snapshots, and [[src/farmbench/persistence/persisted-json.ts#parsePersistedState]] re-validates shape. A mismatch raises [[src/farmbench/persistence/persisted-json.ts#PersistedDataError]] instead of returning suspect state.

## Manifest and result sealing

Attempt manifests and result records carry content hashes and provenance fingerprints.

[[src/farmbench/season/manifests.ts#attemptContentHash]] hashes a manifest core, and [[src/farmbench/runner/results.ts#buildResultProvenance]] binds run identity. [[src/farmbench/runner/results.ts#resultProvenanceFingerprint]] fingerprints provenance, [[src/farmbench/runner/results.ts#verifySealedRunResultRecord]] verifies a seal, and [[src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed]] prevents seed leakage.

## Archive roots

Archives hash the artifact tree so export, import, and verify share one root.

[[src/farmbench/persistence/archive.ts#buildRunArchive]] returns a run archive with a root hash, and [[src/farmbench/persistence/archive.ts#verifyRunArchive]] recomputes it. [[src/farmbench/persistence/archive.ts#exportRunBundle]] and [[src/farmbench/persistence/archive.ts#importRunBundle]] carry the same root across machines.

## Cross-linking

Provenance ties catalog, rules, scoring, engine build, and model settings to one result.

[[src/farmbench/runner/results.ts#ResultProvenanceSchema]] lists the bound fields, and [[src/farmbench/season/orchestration.ts#AttemptManifest]] records them per attempt. This makes cross-run comparisons auditable and gives [[validity#Publication gates]] something concrete to check.
