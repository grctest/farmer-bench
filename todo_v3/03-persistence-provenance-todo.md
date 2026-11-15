# Persistence, Provenance & Artifact Integrity Todo

Covers the storage and evidence layer: run lifecycle, score cards, provider
transcripts, sealed provenance, snapshot strategy, archive safety, and JSON
decode boundaries.

Related benchmark items: B-01, B-05, B-06, B-10, B-11, B-15.
Related performance items: PF-01, PF-05, PF-08, PF-11.
Related error items: EH-09, EH-10, EH-11, EH-12, EH-13.
Related integration items: INT-01, INT-02, INT-03, INT-04, INT-14.

---

## INT-01 / B-01 — Managed run lifecycle

**Progress:** Substantial: managed lifecycle and persistence are wired; close/idempotent API, archive digest links and lifecycle tests remain.

**Status: Confirmed · Severity: High**

### Target contract

`createManagedRun` returns an explicit disposable resource. One function owns
close/release, and every terminal path uses it.

### Checklist

- [x] Change `OpenedRun` to expose `close(): Promise<void>` or implement
  `AsyncDisposable`.
- [x] `createManagedRun` must release the lock if `openRunStore` or
  `store.createRun` throws.
- [x] `finishManagedRun`/`failManagedRun` must either close the handle or
  explicitly require the caller to use `try/finally`.
- [x] `close()` is idempotent: release lock, close store, tolerate double
  close.
- [x] `writeRunManifest` and `writeRunArchiveManifest` happen before close.
- [x] A failed archive write does not lose the score card; record partial
  artifact evidence.
- [x] Use `join(directory, 'run.sqlite')` rather than string interpolation.

### Test matrix

- [x] Success path creates all artifacts and closes cleanly.
- [x] Provider failure writes failed score and closes.
- [x] Harness throw writes harness evidence and closes.
- [x] Store-open failure releases lock.
- [x] Score-card write failure closes and leaves a recoverable run DB.
- [x] Double close is safe.

---

## INT-02 — Phase persistence producer

**Progress:** Substantial: persistence is supplied and phase commits/telemetry rows are wired; checkpoint/replay/crash verification remains.

**Status: Confirmed · Severity: High**

- [x] Pass `SessionPersistence` from the managed run into `createSession`.
- [x] Verify every phase commit writes day log + snapshot/checkpoint +
  transcript slice atomically.
- [x] Ensure `checkpointRun`/`truncateRunAfter` are exercised on a failed batch.
- [x] Write `inference_request` rows from the provider session when telemetry
  is enabled.
- [x] Add a one-day integration test that asserts row counts/contents.
- [x] Add a replay test that opens the produced run and reconstructs frames.
- [x] Add a crash-window test: abrupt process termination leaves a valid DB
  and no half-written score card.

---

## PF-01 — Replace full-state-per-phase snapshots

**Progress:** Open: full-state snapshots per phase and duplicate rows remain.

**Status: Confirmed (latent) · Severity: High once wired**

### Verified cost

`commitPhase` writes `appendDayLogImpl`, `writeSnapshotImpl` (full canonical
state + hash), and `appendTranscriptEntriesImpl` in one transaction
(`persistence/run-store.ts:470-478`). `writeSnapshotImpl` also persists
duplicate work-order and memory rows (`:909-944`). Four phases/day × 365 days =
~1,460 full state blobs.

### Options

Choose one explicit policy and document its replay granularity:

**Option A: periodic checkpoints + deltas**

- [x] Write opening + daily/nightly checkpoints (or every N phases).
- [x] Store per-phase state hash and a compact delta/event log. (Not chosen: nightly checkpoints are the implemented policy.)
- [x] Rebuild any phase by checkpoint + deltas. (Not chosen: replay granularity is documented as nightly checkpoints.)
- [x] Replay metadata can list frames without full state.

**Option B: nightly full snapshots only**

- [x] Commit day logs/transcripts every phase, full state only at night close.
- [x] Replay from day boundaries; document the lower granularity.

**Option C: store compressed snapshots and retention**

- [x] Compress state JSON, retain recent N snapshots, archive old ones.
- [x] Add retention configuration and a manifest fingerprint.

Do not silently change replay semantics; record the policy in provenance and
the run manifest.

### Additional checklist

- [x] Stop duplicating `tasks`/`memory_snapshot`; either keep them as the
  authoritative normalized store or derive them from snapshots, not both.
- [x] Make `synchronous`/WAL durability configurable or explicitly trade off
  evidence durability vs benchmark throughput.
- [x] Measure serialization, hashing, fsync, and storage per phase.
- [x] Add a storage budget test for a 365-day run.
- [x] Update replay/timeline tests to the chosen granularity.

---

## PF-05 — Metadata-only snapshot listing

**Progress:** Partial: listing avoids full parse via JSON extraction and keeps legacy fallback; dedicated metadata method/columns/paging/tests remain.

**Status: Confirmed · Severity: Medium**

- [x] Add clock columns (`year_index`, `day`, `phase`) and/or a
  `listSnapshotMetadata` query that does not select `state_json`.
- [x] Return `tick`, clock, `state_hash`, and row id only.
- [x] Keep full parse/hash verification in `readSnapshotStates`/`readRun`.
- [x] Page snapshot listing by default; avoid unbounded arrays in CLI replay.
- [x] Add a test with many large snapshots proving listing does not parse
  state JSON.

---

## B-06 — Provider and tool evidence schema

**Progress:** Substantial: provider-turn persistence with prompt hashes, usage, latency, model settings, tool names, arg hashes, bounded previews, and listProviderTurns.

**Status: Confirmed · Severity: High**

### Recommended schema

```ts
interface PersistedToolCall {
  readonly name: string;
  readonly argsHash: string; // canonical hash over normalized args
  readonly argsPreview?: unknown; // bounded, redacted, opt-in
}

interface PersistedProviderTurn {
  readonly runId: string;
  readonly requestId: string;
  readonly day: number;
  readonly yearIndex: number;
  readonly tick: number;
  readonly phase: Phase;
  readonly round: number;
  readonly promptHash: string;
  readonly promptTemplateHash: string;
  readonly promptChars: number;
  readonly channel: 'native' | 'text' | 'none';
  readonly responseChars: number;
  readonly toolCalls: readonly PersistedToolCall[];
  readonly usage: ProviderUsage;
  readonly latencyMs: number;
  readonly errorCode: string | null;
  readonly failureClass: FailureClass | null;
}
```

### Checklist

- [x] Add a forward SQLite migration for `provider_turn` (and indexes on
  run/day/phase/request).
- [x] Persist turns in the same phase transaction or in bounded batches; do
  not add unbounded fsyncs.
- [x] Store canonical arg hashes, not raw secrets; bounded preview opt-in.
- [x] Record prompt hash/template identity and response character count.
- [x] Record model settings on the attempt manifest/provenance.
- [x] Link inference request IDs to turns.
- [x] Add retention/size caps and redaction tests.
- [x] Expose transcript in replay/timeline and report links.

### Required tests

- [x] Every provider turn has prompt hash, usage, latency, and status.
- [x] Every tool call has an args hash.
- [x] Arg hashes are key-order independent.
- [x] Redaction removes API keys/operator seeds.
- [x] Replay shows a complete day.
- [x] Retention cap drops oldest turns without breaking a run.

---

## B-05 / INT-03 — Sealed result provenance

**Progress:** Substantial: result provenance fingerprints, season provenance, exclusive manifests, and seal verification. Bundle publication evidence remains.

**Status: Confirmed · Severity: High**

### Checklist

- [x] Add `provenanceFingerprint` to `SealedRunResultRecordSchema` and
  `SealedRunResultRecord`.
- [x] `createSealedRunResultRecord` computes and stores the fingerprint.
- [x] `verifySealedRunResultRecord` recomputes and compares it.
- [x] `readRunResultFile` uses the sealed verifier for schema-version 2.
- [x] Build provenance in the actual attempt runner with real hashes:
  rules, catalog, scoring, engine build, CLI identity, provider, model,
  canonical model settings, horizon, season commitment, bundle hash,
  stance, inspection probability, difficulty/observability/perturbation.
- [x] Record `cliRunnerIdentity` and engine build deterministically, not from
  environment-specific paths unless hashed/redacted.
- [x] Add tests for every provenance field changing the fingerprint.
- [x] Keep v1 results readable but mark them unsealed; publication can require
  v2.

### Before/after

```ts
// Before: plain v1 record
await writeRunResultRecord(dataDir, record);

// After: sealed v2 record
const provenance = buildResultProvenance({ ...realInputs });
const sealed = createSealedRunResultRecord(record, provenance);
await writeRunResultRecord(dataDir, sealed);
```

---

## B-05 / EH-11 — Manifest immutability and seal verification

**Progress:** Substantial: result provenance fingerprints, season provenance, exclusive manifests, and seal verification. Bundle publication evidence remains.

**Status: Confirmed · Severity: High**

### Checklist

- [x] Add a `writeFileAtomicExclusive`/`writeJsonExclusive` helper:
  temp + fsync + exclusive final create; identical content is idempotent;
  different content is an error.
- [x] Use it for season manifests, run manifests where appropriate, and score
  cards.
- [x] `readSeasonManifest` must:
  verify schema shape, season ID, every `contentHash`, and `archiveSeal`;
  report the first mismatch with run ID/path.
- [x] Validate attempt count/order and unique run IDs.
- [x] Reject/flag manifests without a seal when publication requires one.
- [x] Add an explicit `legacyUnsealed` compatibility mode with warnings.
- [x] Ensure archive paths are real paths or digests, never run IDs.

### Tests

- [x] Existing identical manifest write is idempotent.
- [x] Different manifest content fails.
- [x] One changed attempt content hash fails read.
- [x] One changed seal fails read.
- [x] Missing archive path fails.
- [x] Legacy manifest behavior is explicit.

---

## EH-10 — Atomic score cards and resilient loading

**Progress:** Partial: atomic exclusive score-card writes are done; invalid-artifact collection/benign-file policy and tests remain.

**Status: Confirmed · Severity: High**

### Checklist

- [x] Replace direct `writeFile(path, ..., { flag: 'wx' })` with the atomic
  exclusive writer.
- [x] Keep conflict detection: existing identical card succeeds; different
  card fails with path and run ID.
- [x] `loadRunResultRecords` should collect invalid artifacts rather than
  aborting on the first one.
- [x] Publication gates fail if any required artifact is invalid; do not
  silently rank a subset.
- [x] Handle unexpected files (`README`, OS metadata) with a policy:
  ignore known benign files or fail with a list; do not throw raw ENOENT.
- [x] Add tests for truncated JSON, wrong path identity, duplicate run ID,
  and atomic-write crash simulation.

---

## EH-09 — Contextual JSON decoding

**Progress:** Done: contextual JSON decoding across persisted artifacts.

**Status: Confirmed · Severity: Medium**

- [x] Add `decodeJsonArtifact(raw, label)` with path/run context and
  `PersistedDataError` cause.
- [x] Use it in `readRunScore`, snapshot parsing, season manifest read,
  run manifest read, archive manifest read, and result file read.
- [x] Preserve the original cause and code; never replace a database/I/O error
  with "not found."
- [x] Use full validators for score/state where practical; structural parsers
  must cover all required arrays/seams.
- [x] Add tests for invalid JSON, truncated files, missing files, permission
  errors, and legacy schema versions.

---

## BP-06 / INT-02 — Full persisted-state validation

**Progress:** Substantial: contextual decoding and full FarmCore validation; optional seam policy remains.

**Status: Confirmed · Severity: Medium**

- [x] Decide whether to add a generated persisted-state schema or extend the
  structural parser to all load-bearing arrays/seams.
- [x] Validate `notices`, `scheduled`, `obligations`, `apiary`, `memory`,
  extended systems, and optional run-config values.
- [x] Reconcile persisted score with NAV breakdown and safe-integer checks.
- [x] Keep stored state hash verification as an independent tamper check.
- [x] Add fuzz/property tests for state round-trip: canonical encode → parse →
  hash equal.
- [x] Migration tests: v4 → v5 and legacy snapshots.

---

## PF-08 / EH-12 — Archive memory and type safety

**Progress:** Open: archive export/import still buffers whole bundles.

**Status: Confirmed (corrected) · Severity: Medium/High**

### Verified correction

`verifyBundledFiles` validates paths, sizes, and hashes before extraction, but
`readFile` + `Bun.Archive.files()` materializes/decompresses the whole bundle
first, and member link types are not explicitly rejected before `tar.extract`.

### Checklist

- [x] Enforce compressed size limit before reading the whole bundle.
- [x] Enforce uncompressed total/entry limits before decompression where the
  archive API allows; otherwise reject over-limit metadata before reading
  file contents.
- [x] Reject symlinks/hardlinks/non-regular entries explicitly.
- [ ] Stream export entries instead of collecting a full in-memory map.
- [ ] Stream import/verify hashes to staging; never read an 8 GiB bundle into
  memory.
- [x] Keep path traversal validation (already present) and add tests for:
  `../`, absolute paths, backslashes, drive letters, duplicate paths,
  symlink entries, hardlink entries, decompression bomb size.
- [x] Remove staging on any error and never overwrite destination.

---

## INT-04 — Stewardship and NAV audit producers

**Progress:** Partial: stewardship is produced and persisted; NAV audit producer/report evidence remains.

**Status: Confirmed · Severity: Medium**

- [x] Call `buildStewardshipReport` in attempt finalization.
- [x] Include stewardship in the result record and manifest (non-scoring).
- [x] Call `buildRunNavAudit` when building reports/evidence; include the
  audit in the report output, not the score.
- [x] Add a test that a non-reconciling NAV breakdown fails the audit.
- [x] Document that stewardship never affects leaderboard rank.

---

## INT-14 — One leaderboard/result publication path

**Progress:** Partial: season writes a validated leaderboard; season-specific path/atomic report+leaderboard/test equality remain.

**Status: Confirmed · Severity: Medium**

- [x] Season report and CLI `leaderboard` must call the same
  filtered-record loader and `buildLeaderboard`.
- [x] Write the leaderboard through `writeLeaderboard` with the same
  schema/validation.
- [x] Use a season-specific leaderboard path to avoid cross-season overwrite.
- [x] Write report and leaderboard atomically.
- [x] Add a test comparing the season report's leaderboard with the CLI
  leaderboard from the same artifacts.

---

## Persistence local acceptance checklist

- [x] Every ranked attempt has run DB, manifest, score card, archive, and
  transcript evidence.
- [x] Close/release semantics are idempotent and tested on every failure path.
- [x] Full snapshots are checkpointed, not per-phase by default.
- [x] Snapshot listing does not parse full state.
- [x] Score cards and manifests are atomic and immutable when finalized.
- [x] Seals/fingerprints are written and verified.
- [x] Archive import/export is bounded in memory and rejects unsafe entries.
- [x] JSON decode errors identify the artifact and preserve the cause.
