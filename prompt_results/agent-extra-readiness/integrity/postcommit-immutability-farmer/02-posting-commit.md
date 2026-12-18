# Stage 2 — Posting commit

**Lens question:** does every committed ledger posting become fixed at commit? Trace
`persistLedgerAndEvents` end to end and decide whether a later edit can change a stored row.

**Evidence label:** source-verified. No runtime probe was run; the operator brief restricts this
run to static evidence.

## Contract

- [[lat.md/persistence.md#Run store]]: "Every phase commit binds the serialized `FarmState` and its
  `state_hash` to the day log, transcript slice and grid records for the same snapshot id."
- [[lat.md/persistence-formats.md#Snapshot storage module]]: `persistLedgerAndEvents` "appends only
  records newer than the per-run watermark and rejects any post-commit edit to a ledger posting or
  event".
- [[lat.md/design-decisions.md#Immutable state]]: engine state is treated as immutable; updates
  spread into new objects instead of mutating in place.
- [[lat.md/persistence-formats.md#Migrations module]]: v5 adds `state_hash` plus posting/event
  watermarks; v10 adds per-row ledger/event hashes.

## Implementation trace

1. Writer: `src/farmbench/engine/ledger.ts#postLedgerEntry` (lines 215–265) allocates a monotonic
   `POST-` id from `nextPostingSequence`/highest existing id and returns
   `postings: [...ledger.postings, posting]`. It never assigns into an existing element.
2. Phase commit: `src/farmbench/runner/phase-advance.ts#advanceSessionPhase` (lines 162–174) calls
   `src/farmbench/runner/session-commit.ts#commitSessionPhase`, which calls
   `RunStore.commitPhase`.
3. Transaction: `src/farmbench/persistence/run-store.ts#commitPhaseImpl` (lines 1275–1307) wraps
   day-log append, `writeSnapshotImpl`, transcript append and pruning in `db.transaction(...)`.
4. Snapshot: `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (lines 62–107)
   calls `persistLedgerAndEvents` **before** serializing/hashing state and inserting the snapshot.
   A throw therefore rolls the whole phase commit back.
5. Append guard: `persistLedgerAndEvents` (lines 142–230):
   - reads watermarks only on schema ≥ v5 (lines 148–152);
   - starts at the watermark, or at 0 if the state array shrank below it (lines 155–160);
   - inserts with `ON CONFLICT (run_id, posting_id) DO NOTHING` (lines 164–168);
   - when the insert did nothing, reads the stored row and throws if `payload_json` or the stored
     `row_hash` disagrees (lines 190–201);
   - finally writes the new watermarks as the array lengths (lines 222–229).
6. Reader: `snapshot-storage.ts#parseHashedRow` (lines 238–258) re-canonicalizes the decoded
   payload and throws `PersistedDataError('ROW_HASH_MISMATCH')` on a null or mismatched digest;
   `readLedgerRows` (lines 277–284) maps every row through it.

## What works

- The ledger table has no UPDATE or DELETE path in live code. A repository-wide search for
  `UPDATE ledger`, `DELETE FROM ledger`, `REPLACE INTO` finds none; only the v10 `ALTER TABLE` and
  the row-hash backfill touch it.
- `ON CONFLICT DO NOTHING` is the right primitive: a second insert with the same primary key can
  never replace the stored payload.
- The equality guard turns a conflicting re-append into a hard failure instead of a silent
  divergence.
- Because the guard runs inside the `commitPhase` transaction, a rejected posting leaves no
  partial rows and no watermark advance.
- `truncateRunAfterImpl` deliberately retains ledger rows and resets watermarks to 0
  (`run-store.ts:1173–1220`), so a rollback re-scans the whole prefix and re-persistence converges.
- Reads verify the per-row digest, so a payload edit without a matching digest fails.

## What is broken or missing

1. **The guard only covers the suffix above the watermark** (`snapshot-storage.ts:155–160`,
   `184–221`). If an already-persisted posting is rewritten in state while the array stays the
   same length or grows, `slice(postingStart)` skips it; the rewrite then enters the next
   snapshot (which hashes whatever state it is given) while the ledger table keeps the original
   row. Nothing on the read side reconciles the two copies. (Finding F3.)
   - The two live in-place posting rewriters are
     `src/farmbench/engine/agronomy.ts#withWeedOrderTags` (lines 754–769) and
     `src/farmbench/engine/crop-plan.ts#withPostingFieldId` (lines 25–37). Both are safe today
     only because each caller captures a count immediately before appending:
     `agronomy.ts:2222–2226` (`settledLedger.postings.length - 1`) and
     `crop-completion-harvest.ts:514–535`, `555–573` (`beforeStone`/`beforeRock`). Nothing
     enforces that convention, and a caller that passes `0` would rewrite the whole journal.
   - `src/farmbench/runner/reflection.ts#hasNonRoutinePosting` (lines 91–116) is a second
     consumer that assumes append-only and only inspects the suffix.
2. **Post-commit conflict errors are untyped.** Lines 199 and 218 throw plain `Error`, not
   `PersistedDataError` with a stable code. (Finding F8.)
3. **The row digest does not cover the `tick` column.** `row_hash` hashes `payload_json` only
   (`snapshot-storage.ts:185–189`), while `readLedgerRows` orders by the unhashed `tick` column
   (lines 277–282). (Finding F4.)
4. **Persistence cadence in scored seasons is nightly.** `src/farmbench/season/attempt.ts`
   opens the run with `snapshotMode: 'nightly'` (lines 496–509), and `commitPhaseImpl` only takes a
   snapshot at tick 0, night, or the year tick (lines 1292–1296). Ledger/event rows for a whole day
   are therefore written once at night; an intra-day in-memory rewrite before that commit has no
   earlier persisted copy to be compared with.

## Fix

- At commit, compare the **entire** state prefix with stored rows (the conflict branch already
  does one indexed read per duplicate, so a full scan is bounded by journal size), or persist a
  rolling chain digest per run and verify it on read.
- On read, cross-check `readLedgerRows`/`readEventRows` against the newest snapshot's
  `ledger.postings`/`events` and fail on a missing, extra or changed id.
- Replace the `beforeCount` convention in `withWeedOrderTags`/`withPostingFieldId` with an
  append-only helper that returns the tagged posting directly, so no caller can address an old
  index.
- Throw `PersistedDataError('ROW_HASH_MISMATCH', ...)` with run id, row id and a
  retained-branch hint instead of a bare `Error`.
- Include `tick`/`start_tick` in the row digest (see F4).
