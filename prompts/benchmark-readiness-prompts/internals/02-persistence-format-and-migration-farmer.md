# Prompt: The persistence-format and migration farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: persisted JSON, snapshots, archives and databases validate their shape, version and hashes, and a newer/legacy schema is refused or migrated rather than silently misread**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the persistence surface — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/persistence-formats.md` — atomic writes, run directories and locks, persisted JSON, archives/bundles, grid snapshots, migrations, snapshot storage, lifecycle helpers and prepared statements.
- `lat.md/persistence.md` — run store, manifests/archives and canonical state.
- `lat.md/provenance-integrity.md#Snapshot integrity` — row hashes, watermarks and snapshot/ledger agreement.
- `lat.md/public-api.md#Versioning` — the schema version that gates migrations.

From these documents first, understand how a run directory, its database, snapshots and archives are supposed to be written, validated and migrated, and what "fail closed on corruption or unknown version" must guarantee.

## 2. Audit objective

Audit the persistence path with temporary run directories. Do not invoke a live model provider; use a scripted run or hand-crafted fixtures in `/tmp`. Exercise: an atomic write and an exclusive write collision, a held lock and forced release, malformed persisted JSON, a legacy/unsupported schema version, a corrupted snapshot row, a tampered archive manifest, an archive bundle round-trip and a grid snapshot restore. Confirm that bad data fails with a typed error instead of being coerced, and that no command creates a database on a read-only check. The audit is not about farm profitability; it is about whether the persistence and migration contract is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real validation/migration effect, not a notice-only result):

1. **Atomic writes** — do `writeFileAtomic` and `writeFileAtomicExclusive` replace atomically and refuse an existing exclusive target?
2. **Run directories and locks** — do `createRunDirectory`, `runDirectoryPath`, `acquireRunLock` and `forceReleaseRunLock` reject a held lock and safe-encode run identity segments?
3. **Persisted JSON** — do `parsePersistedState`, `parsePersistedOutcome`, `parsePersistedScore`, `parsePersistedToolCalls` and `decodeJsonArtifact` reject malformed or unknown-version payloads with `PersistedDataError`?
4. **Archives and bundles** — do `buildRunArchive`, `exportRunBundle`, `importRunBundle`, `verifyRunArchive` and `verifyRunBundle` enforce limits (`DEFAULT_ARCHIVE_LIMITS`, `ArchiveLimitError`) and detect tampering?
5. **Grid snapshots** — do `persistGridSnapshots`, `readLatestGridSnapshots` and `restoreGridSnapshotsForReplay` restore a matching grid and reject a mismatched one?
6. **Migrations** — do `MIGRATIONS` / `latestSchemaVersion` migrate a legacy store and does `readSchemaVersion`/`openRunStore` refuse a newer version or legacy store before read-only access?
7. **Snapshot storage** — do `persistLedgerAndEvents`, `persistTasksAndMemory`, `pruneSnapshots`, `readWatermarks`, `verifyHashedRowPayload` and `verifySnapshotMatchesLedger` keep rows and watermarks consistent?
8. **Run lifecycle** — do `markRunFailed`, `finishRun`, `inspectRun` and their managed wrappers persist the documented states and refuse invalid transitions?
9. **Prepared statement cache** — does the statement cache reuse compiled statements without leaking an open handle across a closed store?
10. **Read-only safety** — do read-only opens check the database path first and avoid creating a new file?
11. **Evidence** — do temp-directory fixtures show the documented rejections and migrations actually occur, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether each persistence helper is wired and enforces its contract. Specifically verify:

- `src/farmbench/persistence/atomic-write.ts#writeFileAtomic`, `#writeFileAtomicExclusive`
- `src/farmbench/persistence/run-directory.ts#createRunDirectory`, `#runDirectoryPath`, `#acquireRunLock`, `#forceReleaseRunLock`
- `src/farmbench/persistence/persisted-json.ts#parsePersistedState`, `#parsePersistedOutcome`, `#parsePersistedScore`, `#parsePersistedToolCalls`, `#decodeJsonArtifact`, `#PersistedDataError`
- `src/farmbench/persistence/archive.ts#buildRunArchive`, `#exportRunBundle`, `#importRunBundle`, `#verifyRunArchive`, `#verifyRunBundle`, `#DEFAULT_ARCHIVE_LIMITS`, `#ArchiveLimitError`
- `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots`, `#readLatestGridSnapshots`, `#restoreGridSnapshotsForReplay`, `#getGridStatus`
- `src/farmbench/persistence/migrations.ts#MIGRATIONS`, `#latestSchemaVersion`
- `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents`, `#persistTasksAndMemory`, `#pruneSnapshots`, `#readWatermarks`, `#verifyHashedRowPayload`, `#verifySnapshotMatchesLedger`
- `src/farmbench/persistence/run-store.ts#openRunStore`, `#assertLegacyInvariants`
- `src/farmbench/persistence/run-manager.ts#markRunFailed`, `#finishRun`, `#inspectRun`
- Confirm a corrupt row/row hash yields the typed `ROW_HASH_MISMATCH`/`STATE_HASH_MISMATCH` path rather than a generic parse error.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on persistence formats, locks, snapshot integrity, archives and migrations. Do not audit farm mechanics beyond what a persisted artifact carries. Do not weaken a validator, hash check or version gate; report the gap instead. Expected rejections (corrupt JSON, wrong version, tampered archive) are successful outcomes; a silent coercion is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/benchmark-readiness/internals/persistence-format-and-migration-farmer/` under `prompt_results/` (separate from the other result roots). Within it create markdown documents mapping each stage of the persistence loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a temp-directory probe showing the observed result.
