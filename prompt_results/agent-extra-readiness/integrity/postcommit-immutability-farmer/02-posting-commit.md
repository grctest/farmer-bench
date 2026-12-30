# 02 — Posting commit

Trace `persistLedgerAndEvents`; does it append rows in a way that fixes their content at commit?

**Verdict:** Yes at the storage layer. Postings are inserted once with a canonical payload and a SHA-256 `row_hash`; re-inserting the same `posting_id` with a different payload throws `ledger posting <id> changed after commit`. One watermark blind spot was found (see `05-mutation-probe.md` and `findings-and-fixes.md` F1).

## Docs that define intent

- [[lat.md/persistence-formats.md#Snapshot storage module]]: "`persistLedgerAndEvents` appends only records newer than the per-run watermark and rejects any post-commit edit to a ledger posting or event."
- [[lat.md/persistence-formats.md#Migrations module]]: v5 adds posting/event watermarks; v10 adds per-row hashes with dedup indexes.
- [[lat.md/persistence.md]]: "a changed ledger or event row cannot match its per-row hash".

## Implementation (`source-verified`)

`src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents`:

1. Reads the schema version (`readSchemaVersion`) to gate legacy behaviour (v5+ watermarks, v10+ row hashes).
2. Reads `run_meta.posting_watermark` / `event_watermark` (or zeros when absent).
3. Computes `postingStart = postings.length < watermark ? 0 : watermark` so a rollback that shrinks the array forces a full rescan.
4. For each posting from `postingStart`:
   - `payload = canonicalStringify(posting)`, `payloadHash = sha256HexUtf8(payload)`.
   - `INSERT INTO ledger (...) VALUES (...) ON CONFLICT (run_id, posting_id) DO NOTHING`.
   - When `changes === 0`, it re-reads the stored row and throws `Error('ledger posting ${id} changed after commit')` if either `existing.payload_json !== payload` or (`existing.row_hash !== null && existing.row_hash !== payloadHash`).
5. Writes new watermarks via `writeWatermarks`.

The snapshot itself is written by `writeSnapshotImpl` in the same transaction (`commitPhaseImpl` in `src/farmbench/persistence/run-store.ts:1398-1444`), canonicalizing state once for both `state_json` and `state_hash`, and deduping on `(run_id, tick, state_hash)`.

## Live-caller chain (`source-verified`)

- `persistLedgerAndEvents` ← `writeSnapshotImpl` (`src/farmbench/persistence/snapshot-storage.ts:68`).
- `writeSnapshotImpl` ← `commitPhaseImpl` (`src/farmbench/persistence/run-store.ts:1431`), `RunStore.writeSnapshot` (`run-store.ts:551`), `RunStore.createRun` (`run-store.ts:403`).
- `commitPhaseImpl` ← `RunStore.commitPhase` (`run-store.ts:556`).
- `RunStore.commitPhase` ← `commitSessionPhase` (`src/farmbench/runner/session-commit.ts:87`) ← `advanceSessionPhase` / `persistReflectionResolution` (`src/farmbench/runner/phase-advance.ts:162,204`) ← `advanceInteractivePhase` (`src/farmbench/runner/dispatcher.ts:814,1722`) ← `invokeTool` (`end_phase`/`end_day`).
- Other commitPhase callers: `src/farmbench/cli/commands/run.ts:147` (`persistScoredRun`) and `src/farmbench/validity/performance.ts:599` (performance profile).
- `persistLedgerAndEvents` also runs from `backfillNormalizedRecords` (`src/farmbench/persistence/run-store.ts:1230`) during migration, so legacy stores reconcile through the same guard.

## Runtime evidence (`runtime-probed`)

`probes/probe-postcommit.seed1.ts` (seed 1, 3 `end_phase` commits):
- `ledgerPostingsBefore = 1`, after 3 phases `ledgerPostingsAfter = 19`, `ledgerRows = 19` — every posting was appended exactly once; no duplicates.
- `snapshotRows = 5` after 5 distinct commits (initial + 3 phases + dedup check), each with a distinct `state_hash`.
- Append-id collision (forcing a rescan with the same `posting_id` and a changed memo): `rejected: Error: ledger posting POST-000001 changed after commit`.
- All 19 ledger rows verify on reload (`readLedgerEvidence` returned 19 without error).

## What is missing / risky

- **Watermark blind spot** (F1): when the in-memory `state.ledger.postings` is edited at an index below the watermark while its length stays at/above the watermark, the append loop never inspects that index. Probe: editing posting `POST-000001`'s memo and re-committing was `accepted`, the normalized `ledger` row stayed intact, and the new snapshot carried the rewritten memo. See `05-mutation-probe.md` and `findings-and-fixes.md` F1 for the fix.
- No agent-facing path triggers `persistLedgerAndEvents` with an explicit "amend" request; the guard is exercised only by retries/rollbacks and tests.

## Fix

- In `persistLedgerAndEvents`, when `hasRowHashes` and `postingStart > 0`, verify the existing prefix `state.ledger.postings.slice(0, postingStart)` against the stored `ledger` rows by index/id/content-hash before appending, throwing `PersistedDataError('ROW_HASH_MISMATCH', ...)`. Mirror the check for `state.events.slice(0, eventStart)`.
- Add a read-time reconciliation helper used by `verifyRun` and `readSnapshotStates` (see `findings-and-fixes.md` F1/F4).
