# Stage 6 — Snapshot read

**Prompt stage:** trace loading snapshots; does every read entry point call the migration/assert gate first?

**Verdict: every production entry point is gated transitively by `openRunStore`, but no read helper asserts the version itself, and two integrity gaps remain inside a correctly opened store.** Findings: [FB-SV-01](findings-and-fixes.md#fb-sv-01--high-a-null-state_hash-is-accepted-as-legacy-at-any-schema-version-so-the-v5-hash-gate-is-bypassable-on-every-snapshot-read), [FB-SV-06](findings-and-fixes.md#fb-sv-06--medium-snapshot-metadata-columns-tick-year_index-day-phase-are-unverified-side-data-not-covered-by-state_hash).

## Evidence traced

**Read entry points on the store (`src/farmbench/persistence/run-store.ts`):**

| Method | Lines | Row reader |
|---|---|---|
| `readRun` | 377-410 | `readLatestSnapshotImpl` at 396 |
| `scoreRunAtStop` | 412-483 | `readOpeningStateImpl` 430, `readSnapshotImpl` 431 |
| `readOpeningState` | 502-504 | `readOpeningStateImpl` (959-971) |
| `readLatestSnapshot` | 590-592 | `readLatestSnapshotImpl` |
| `readLedgerEvidence` / `readEventEvidence` | 593-598 | `readLedgerRows`/`readEventRows` |
| `listEventEvidenceWithSeq` | 599-601 | `readEventEvidenceWithSeqImpl` (910-942) |
| `readLatestGridSnapshots` | 603-605 | `grid-snapshots.ts#readLatestGridSnapshots` |
| `readSnapshotStates` | 607-632 | `parseSnapshotRow` at 624 |
| `listSnapshots` | 634-636 | `listSnapshotsImpl` (1223-1272) |

**Where the gate is.** None of these methods calls `migrate` or `assertCurrentSchema`. The only gate is in `openRunStore` (303-341), which either migrates a writable store to the latest version or refuses a read-only store that is not exactly current. Every production caller receives its `RunStore`/`RunStoreReader` from `openRunStore` (`with-single-run.ts`, `run-manager.ts`, the season attempt, the Elysia manager), so the gate holds transitively. The exported row helpers in `snapshot-storage.ts` take a raw `Database` and perform no version assertion of their own; the only production caller of those helpers is `run-store.ts` itself. The one other direct `new Database` in `src` is `archive.ts#checkpointSqlite` (116-135), which only checkpoints the WAL and never reads snapshots.

**Integrity inside the gate.**

- `parseSnapshotRow` (`snapshot-storage.ts`, 338-360) recomputes the canonical hash and compares it to the stored hash **only when the stored hash is non-NULL**, then runs `assertStateInvariants` (which rejects any `schemaVersion !== 1`, `invariants.ts` 127-130). With a NULL stored hash it returns the recomputed hash as if it had been verified (FB-SV-01).
- `readOpeningStateImpl` (`run-store.ts`, 959-971) also goes through `parseSnapshotRow`; `run_opening.state_hash` is `NOT NULL` in the v8 schema (`migrations.ts`, 157-163), so the NULL branch is unreachable there.
- `listSnapshotsImpl` (`run-store.ts`, 1223-1272) reads only metadata columns and throws a plain `TypeError` when `state_hash`, `year_index`, `day` or `phase` is NULL (1251-1260). It never verifies the stored hash against `state_json`. `readSnapshotStates` returns `tick: row.tick` next to `clock: parsed.state.clock` without comparing them (623-631), so the hashed state and the unhashed coordinates can disagree (FB-SV-06).
- Ledger/event readers (`readLedgerRows`, `readEventRows`, `readEventEvidenceWithSeqImpl`) all reject a NULL row digest after v10 (`parseHashedRow`, 243-249; `run-store.ts`, 927-932).

## What works

- No production read can run against a legacy or future store: the handle is either fully migrated (writable) or refused (read-only).
- Full-state reads (`readRun`, `readLatestSnapshot`, `readSnapshotStates`, `readOpeningState`, `scoreRunAtStop`) all pass through the same `parseSnapshotRow`, which re-hashes and runs the invariant hub.
- Ledger/event evidence fails closed on a missing digest.

## What is broken or missing

- A NULL `state_hash` skips the only authenticity check (FB-SV-01).
- Metadata columns used for replay ordering and UI restore are not covered by the hash and are not cross-checked (FB-SV-06).
- `listSnapshotsImpl` throws `TypeError` for a NULL hash while `readSnapshotImpl` accepts it: two readers of the same row disagree about what NULL means.
- The exported row helpers trust their caller for the schema gate; a future script or test that opens a raw `Database` gets no protection.

## Fixes

1. Version-aware `parseSnapshotRow` with `requireHash` (FB-SV-01).
2. Cross-check `row.tick`/clock columns against `state.clock` in `readSnapshotStates`, and stop using unverified metadata for restore decisions (FB-SV-06).
3. Optionally brand the `Database` parameter of the row helpers as a migrated handle produced only by `openRunStore`, so the gate is structural rather than conventional.
