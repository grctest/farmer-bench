# Stage 2 — Watermark read

Question: trace `readWatermarks`; does it return the authoritative committed cursor?

## The code

`src/farmbench/persistence/snapshot-storage.ts#readWatermarks` is a one-statement read:

```sql
SELECT posting_watermark, event_watermark FROM run_meta WHERE run_id = ?
```

It returns `{ postingCount, eventCount }`, defaulting a missing row to `0/0`. The columns were added by `persistence/migrations.ts` v5 ("per-run watermarks make phase commits append only records newer than the last commit").

## Live callers

Exactly one, in the same file:

```
readWatermarks  ← persistLedgerAndEvents (snapshot-storage.ts, line ~151)
persistLedgerAndEvents ← writeSnapshotImpl (line 68)
writeSnapshotImpl ← run-store.ts#createRun / #writeSnapshot / #commitPhaseImpl
```

There is no other reference in `src/`, `scripts/` or tests except tests that read the columns directly. The project's own unused-export ratchet lists both `readWatermarks` and `writeWatermarks` in `scripts/unused-exports-baseline.json` (lines 196–197), i.e. the repository itself records them as exports with no external reference.

## Is it the authoritative committed cursor?

**No, and the docs overstate it.** It is authoritative only for the append optimisation: a value `N` means "the transaction that last wrote this run also appended state postings `[0, N)` and events `[0, M)`". Every read path uses a different cursor authority:

| Consumer | Cursor authority |
|---|---|
| Replay frames | `state_snapshot.id` ordered ascending (`run-store.ts#readSnapshotStates`) |
| Timeline | `day_log.id`, `events.rowid`, `transcript_entry.id` |
| Session commit | in-memory `RunCheckpoint` from `checkpointRun` (`MAX(id)` per table) |
| Dashboard integrity | `checkpointRun` → `saveCursor` |
| Archive | whole SQLite file |

Nothing validates the watermark against the row tables, so it can be wrong in both directions: too high is self-healed by the "array shorter than watermark → rescan from zero" branch; negative or non-integer values are not validated at all and a negative count makes `Array.prototype.slice` start from the end of the array (see [F-08](../findings-and-fixes.md#f-08-low)). A missing `run_meta` row silently reads as zero rather than failing.

## Assessment

`readWatermarks` works and has a live caller, but it is an internal write-side cache, not a committed-cursor authority an agent or verifier can consult. The two watermarks are not surfaced anywhere ([F-10](../findings-and-fixes.md#f-10-low)). No stage-2 defect blocks a season; the contract gap is the unvalidated value ([F-08](../findings-and-fixes.md#f-08-low)).

Evidence: source-verified (`persistence/snapshot-storage.ts`, `persistence/run-store.ts`, `scripts/unused-exports-baseline.json`); committed-artifact (`lat.md/persistence-formats.md#Snapshot storage module`).
