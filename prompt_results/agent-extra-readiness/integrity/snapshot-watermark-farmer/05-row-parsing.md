# Stage 5 — Row parsing

Does replay read exactly the rows in the committed range without duplicates?

**What works (`source-verified`).** `persistLedgerAndEvents` starts at `max(watermark, 0)` per array (`snapshot-storage.ts:155-160`) and re-scans from zero if the arrays shrank below the watermark (rollback case, `:153-154`). Inserts use `ON CONFLICT (run_id, posting_id|event_id) DO NOTHING` (`:164-178`), so re-persisting a suffix cannot mint duplicates. `parseHashedRow` (`:233-248`) and `parseSnapshotRow` (`:328-350`) verify every row read by `readLedgerRows`/`readEventRows` (`:266-284`). `lat.md/runner-internals.md#Replay timelines and perturbation` documents deterministic ordering by tick/sequence/id (`committed-artifact` semantics).

**What is broken/missing.** Migrated pre-v10 rows have NULL digests and bypass verification (postcommit lens F1), so "exactly the committed rows" cannot be proven for a legacy store.

**Fix.** Backfill row hashes (postcommit F1) and surface the replay frame hash to the agent (canonical lens F2).
