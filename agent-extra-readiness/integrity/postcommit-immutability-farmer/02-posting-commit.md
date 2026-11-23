# Stage 2 — Posting commit

## Question

Does `persistLedgerAndEvents` append rows in a way that fixes their content at commit, and does it reject a post-commit edit?

## Intended contract (docs)

`lat.md/persistence-formats.md#Snapshot storage module:47` states that `persistLedgerAndEvents` "appends only records newer than the per-run watermark and rejects any post-commit edit to a ledger posting or event." `lat.md/finance.md#Ledger:7-11` says every money movement is a balanced posting against a fixed chart of accounts, and `lat.md/design-decisions.md#Immutable state:19-23` says state spreads into new objects rather than mutating.

## What works

- The engine append path is genuinely immutable by construction: `src/farmbench/engine/ledger.ts#postLedgerEntry:127-180` validates balance and returns `{accounts, postings: [...ledger.postings, posting]}` at line 180 with a sequential id `POST-${length+1}` (line 172). A repository-wide search for `postings =` / `postings:` writes found no in-place rewrite in `src/`; every producer appends.
- `persistLedgerAndEvents` writes rows with `INSERT ... ON CONFLICT (run_id, posting_id) DO NOTHING` and, on conflict, compares the stored `payload_json` to the recomputed canonical payload, throwing `ledger posting ${id} changed after commit` on a mismatch (`snapshot-storage.ts:154-177`).
- The commit boundary is transactional: `run-store.ts#createRun:318-337` and `#commitPhase` call `writeSnapshotImpl` (`snapshot-storage.ts:64-99`) inside one SQLite transaction; `persistLedgerAndEvents` is the first statement (line 70), so postings are durable before the snapshot row and tasks/memory.
- Fixed-seed evidence: `full-year-v2.ts` produced 393 in-memory postings and `dbPostingRows:393` — a 1:1 append with no loss or duplication across 1460 ticks.

## What is broken or missing for an AI agent

- **The equality guard is unreachable for committed rows.** `persistLedgerAndEvents:141-152` starts at `watermarks.postingCount`, so every already-committed posting is skipped. `guard.ts` proved: in-place edit with the same length → `threw:null`; append a new posting plus edit an old one → `threw:null`; only shrinking the array below the watermark → `threw:"ledger posting POST-000001 changed after commit"`. The guarantee survives rollbacks but not ordinary in-place edits.
- **Rows carry no hash.** `migrations.ts:31-38` defines `ledger(run_id, posting_id, tick, payload_json)` with no digest column; `events-guard.ts: dbPostingHasHashColumn` equivalent (`snapshot-storage.ts` insert statement at line 155) confirms only `payload_json` is stored. At commit the content is fixed in the sense that the row is written once, but nothing binds the row to a verifiable digest afterward.
- **Divergence is silent.** After the guard probe's in-place edit, the stored `payload_json` still holds the original memo while engine state holds the edited memo. No read path compares them, so the normalized ledger table and the authoritative `state_json` can disagree without any error or log.
- **No agent visibility into commit success.** There is no tool result that reports the posting count, watermark, or commit id; the agent only sees `activity.postings` for the current day (stage 1).

## Fix

1. Add a `row_hash TEXT NOT NULL` column to `ledger` and `events` in a new forward migration (`migrations.ts#MIGRATIONS`), computed as `sha256HexUtf8(canonicalStringify(payload))` at insert (`snapshot-storage.ts:154-165`), and backfill existing rows in the migration.
2. Make the integrity check independent of the append cursor: on every commit, select every stored row's `row_hash` for the run and compare with the in-memory payload, throwing `PersistedDataError('ROW_HASH_MISMATCH', …)` for any mismatch — keep the watermark purely as an insert optimization.
3. Detect same-length in-place edits by always comparing ids and hashes over the full array, not only `slice(postingStart)`; add a regression test for the three `guard.ts` cases.
4. Return a commit receipt (posting count, event count, watermark pair, latest snapshot hash) from `RunStore.commitPhase` and surface it through the new integrity tool (stage 1).

## Evidence citations

`src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents:134-198` (guard `:154-189`, watermark skip `:141-152`), `#writeSnapshotImpl:64-99`, `#writeWatermarks:121-132`, `#readWatermarks:103-118`; `src/farmbench/persistence/migrations.ts:31-46`; `src/farmbench/engine/ledger.ts#postLedgerEntry:127-180`; `src/farmbench/persistence/run-store.ts#createRun:318-337`; probe `guard.ts` and `full-year-v2.ts`.
