# Provenance and integrity

Hashes bind state, scores, manifests, results, and archives into one verifiable chain.

Every publication claim can be re-derived from bytes, so tampering and silent drift fail checks. See [[design-decisions#Hash order]] and [[persistence-formats]].

The chain spans two hash families: [[src/farmbench/core/canonical.ts#canonicalHash]] prefixes a versioned domain string before SHA-256, while persisted snapshots and archive entries hash serialized bytes or file streams directly ([[persistence-formats#Persistence formats#Archives and bundles]]). Readers re-derive rather than trust: malformed JSON, shape mismatches and stale digests raise typed errors instead of returning suspect state ([[provenance-integrity#Provenance and integrity#Snapshot integrity]]). Wall-clock and environment-dependent telemetry are deliberately excluded from scored hashes so a seed's seal reproduces across machines, and a missing seal is reported as unsealed rather than silently accepted.

## Canonical hashing

Canonical JSON plus SHA-256 gives stable identity independent of key order or locale.

[[src/farmbench/core/canonical.ts#canonicalHash]] hashes canonical bytes with a domain version and no cache, while [[src/farmbench/core/canonical.ts#canonicalHashCached]] builds the same domain-prefixed digest through the identity-keyed subtree cache in [[src/farmbench/core/canonical.ts#canonicalStringifyCached]]; cached digests stay correct only because state updates never mutate a cached object in place. [[src/farmbench/engine/facade.ts#stateHash]] hashes whole farm state, and [[src/farmbench/engine/scoring.ts#SCORING_POLICY_HASH]] pins scoring policy.

[[src/farmbench/core/canonical.ts#canonicalStringify]] rejects anything unstable: non-finite or unsafe-integer numbers, `-0`, circular references, symbol keys, accessor properties, non-plain prototypes and the reserved `$farmbenchType` tag. Object keys are sorted by UTF-16 code units via [[src/farmbench/core/canonical.ts#compareCodeUnits]] — never `localeCompare` — so identical state hashes identically regardless of insertion order or machine locale; `Map` entries and `Set` values are sorted and type-tagged too. The `farmbench-canonical-json-v1` prefix plus a NUL separator binds digests to [[src/farmbench/core/canonical.ts#CANONICAL_VERSION]], preventing cross-format reuse. [[src/farmbench/engine/scoring.ts#SCORING_POLICY_HASH]] covers `farmbench-scoring-v3`, both haircut tables, the outcome→basis rule and the quality-basis constants, so any policy edit invalidates provenance.

## Snapshot integrity

Snapshots store a state hash and re-verify it on every read.

[[src/farmbench/persistence/run-store.ts#RunStore]] writes hashes with snapshots, and [[src/farmbench/persistence/persisted-json.ts#parsePersistedState]] re-validates shape. A mismatch raises [[src/farmbench/persistence/persisted-json.ts#PersistedDataError]] instead of returning suspect state.

[[src/farmbench/persistence/run-store.ts#PROVIDER_TURN_RETENTION|5,000]] provider-turn rows are retained per run (oldest pruned first), while ledger and event rows are content-addressed and deliberately retained across `truncateRunAfter` so a re-run converges instead of duplicating. Snapshot cadence is chosen by [[src/farmbench/persistence/run-store.ts#SnapshotMode]]: `phase` writes every phase, while `nightly` keeps tick 0, night and the year boundary and relies on day logs for intra-day replay. On read, [[src/farmbench/persistence/persisted-json.ts#parsePersistedState]] checks the load-bearing shape — clock phase, finance cash, ledger and field/machine arrays — and [[src/farmbench/persistence/persisted-json.ts#parsePersistedScore]] additionally requires safe-integer totals and `profitCents` to reconcile opening and terminal NAV; unknown outcome strings fail closed through [[src/farmbench/persistence/persisted-json.ts#parsePersistedOutcome]]. The immutable opening state is written once at run creation, so scoring refuses to invent a replacement if it was pruned.

## Manifest and result sealing

Attempt manifests and result records carry content hashes and provenance fingerprints.

[[src/farmbench/season/manifests.ts#attemptContentHash]] hashes a manifest core, and [[src/farmbench/runner/results.ts#buildResultProvenance]] binds run identity. [[src/farmbench/runner/results.ts#resultProvenanceFingerprint]] fingerprints provenance, [[src/farmbench/runner/results.ts#verifySealedRunResultRecord]] verifies a seal, and [[src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed]] prevents seed leakage.

The scored core covers identity, outcome, score, usage and provenance only; latency and observer-error fields stay on the manifest so the same seed reseals identically. [[src/farmbench/season/manifests.ts#sealManifestContentHashes]] sorts attempts by `runId` and hashes their content hashes into `archiveSeal`; a bundle missing that seal is marked `legacyUnsealed`, and publication readers can require it. On the result side, sealed cards use `schemaVersion: 2` and the public v1 view comes from [[src/farmbench/runner/results.ts#asRunResultRecordView]], which verifies the seal before the cast. [[src/farmbench/runner/results.ts#verifySealedRunResultRecord]] recomputes [[src/farmbench/runner/results.ts#resultProvenanceFingerprint]] and checks that provenance provider and model key match the run. [[src/farmbench/runner/results.ts#validateRunResultRecord]] also asserts NAV reconciliation and integer profit, that failed attempts are excluded from ranking, and that token usage sums to the total. Seed hygiene is enforced by [[src/farmbench/runner/results.ts#stripPrivateArtifactFields]], which drops private keys and redacts credential-shaped values, and [[src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed]], which scans committed season seeds; [[src/farmbench/runner/results.ts#writeLeaderboard]] collects those seeds before a public write.

## Archive roots

Archives hash the artifact tree so export, import, and verify share one root.

[[src/farmbench/persistence/archive.ts#buildRunArchive]] returns a run archive with a root hash, and [[src/farmbench/persistence/archive.ts#verifyRunArchive]] recomputes it. [[src/farmbench/persistence/archive.ts#exportRunBundle]] and [[src/farmbench/persistence/archive.ts#importRunBundle]] carry the same root across machines.

The root is `canonicalHash({runId, entries: [{path, size, hash}]})` over entries sorted by path, so traversal order cannot change it. Before any hashing, a SQLite WAL checkpoint folds recent commits into `run.sqlite`; transient WAL/SHM/lock files and the archive manifest itself are excluded from the tree. [[src/farmbench/persistence/archive.ts#DEFAULT_ARCHIVE_LIMITS]] caps 10,000 entries, 2 GiB per file, 8 GiB total and an 8 GiB compressed bundle, and [[src/farmbench/persistence/archive.ts#ArchiveLimitError]] fails closed with `ARCHIVE_TOO_LARGE` rather than truncating. Import checks declared sizes before reading bytes, verifies every entry hash, rejects symlinks and non-regular files after staging, and only then renames staging into place; export refuses to write inside the run directory and never overwrites an existing destination.

## Cross-linking

Provenance ties catalog, rules, scoring, engine build, and model settings to one result.

[[src/farmbench/runner/results.ts#ResultProvenanceSchema]] lists the bound fields, and [[src/farmbench/season/orchestration.ts#AttemptManifest]] records them per attempt. This makes cross-run comparisons auditable and gives [[validity#Publication gates]] something concrete to check.

[[src/farmbench/runner/results.ts#ResultProvenanceSchema]] binds eleven mandatory fields — rules, catalog, scoring and engine-build hashes, CLI runner identity, provider/model/settings, horizon days, season commitment and bundle hash — plus optional stance, inspection probability, difficulty, observability, perturbation, ruleset, livestock detail and cell size. [[src/farmbench/season/orchestration.ts#AttemptManifest]] carries `stateHash`, `archiveDigest`, `contentHash` and `promptTemplateHash` alongside the score, and `engineBuildHash` comes from [[src/farmbench/version.ts#ENGINE_VERSION]]. Together these let [[src/farmbench/runner/results.ts#compareRunResultRecords]] diff a submission against its official archive without re-running the engine, and give the publication gates a concrete set of fields to check.
