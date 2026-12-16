# Atomic commit and WAL

## What the design promises

- `lat.md/persistence.md#Run store`: writers enable foreign keys, a 5,000 ms busy timeout and WAL with `synchronous = FULL`; `commitPhase` writes day-log, snapshot, transcript and grid rows in one transaction.
- `lat.md/persistence-formats.md#Atomic writes`: manifests and archives are written to a temp path and renamed/linked so readers never see partial data.

## What the code does (source-verified)

- `src/farmbench/persistence/run-store.ts#openRunStore` sets `PRAGMA busy_timeout = 5000`, `PRAGMA journal_mode = WAL` and `PRAGMA synchronous = FULL` for writers (316-324), and runs migrations inside transactions (843-880).
- `commitPhaseImpl` (1274-1306) is `db.transaction(() => { appendDayLogImpl; writeSnapshotImpl; appendTranscriptEntriesImpl; pruneSnapshots; })` - all rows for one phase commit atomically. A crash before commit rolls back; a crash after commit leaves all rows.
- `writeSnapshotImpl` hashes one `canonicalStringify(state)` with `sha256HexUtf8`, and `appendDayLogImpl` dedupes on `(run_id, day, phase, tick, payload_json)`.
- `src/farmbench/persistence/atomic-write.ts#writeFileAtomic` writes a `.<uuid>.tmp` file with mode 0600, fsyncs and renames; `writeFileAtomicExclusive` links instead, failing on `EEXIST`.

## Verdict

PASS for the committed boundary. There is no journal row written *before* the Night pass mutates in-memory state (see 02); the durable unit is the phase.
