# 02 — Watermark read

## Stage question

Does `readWatermarks` return the authoritative committed cursor?

## Source trace

- `readWatermarks(db, runId)` — `src/farmbench/persistence/snapshot-storage.ts:114`.
  Delegates to `readWatermarksOrNull(db, runId) ?? { postingCount: 0, eventCount: 0 }`.
- `readWatermarksOrNull(db, runId)` — `snapshot-storage.ts:126`. Selects
  `posting_watermark, event_watermark FROM run_meta WHERE run_id = ?`; returns
  `null` when there is no `run_meta` row. Its doc comment says callers that display
  a cursor must use this form, because zero is a real watermark whereas absence
  means the store cannot publish a cursor.
- `writeWatermarks(db, runId, postingCount, eventCount)` — `snapshot-storage.ts:146`.
- `RunStore.readAppendWatermarks(runId)` — `src/farmbench/persistence/run-store.ts:629`
  (declared at line 179) wraps `readWatermarksOrNull`.

### Live-caller chain

| Symbol | Callers in `src/` (production) |
|---|---|
| `readWatermarks` | `persistLedgerAndEvents` (`snapshot-storage.ts:168`) only |
| `readWatermarksOrNull` | `readWatermarks` (`snapshot-storage.ts:118`) and `RunStore.readAppendWatermarks` (`run-store.ts:630`) |
| `RunStore.readAppendWatermarks` | **none** — `rg` across `src/` finds only the declaration and the implementation; the sole other hit in the repo is a test/probe script |
| `writeWatermarks` | `persistLedgerAndEvents` (`snapshot-storage.ts:240`) only |

So the documented cursor reader is read by exactly one production consumer: the
incremental-append loop that decides where to start scanning. There is no
verification, replay, API, CLI or tool consumer of the cursor.

`lat.md/persistence-formats.md#Snapshot storage module` names
`readWatermarks`/`writeWatermarks` as the cursor authorities and does not mention
`readWatermarksOrNull` (the not-zero-safe variant that was added to distinguish
a missing metadata row from a real zero).

## Runtime probe (`--seed 1`)

- At run creation `readWatermarksOrNull` returned `{ postingCount: 1, eventCount: 0 }`
  — matching the opening snapshot's single posting.
- After each of the 16 probe commits (`end_phase`/`end_day` across 4 days) the
  watermark read from `run_meta` equaled `state.ledger.postings.length` and the
  number of rows in `ledger` (e.g. `40 / 40 / 40` at day 4).
- Fixing/reading it via `store.readAppendWatermarks` worked in the probe, but the
  method has no production caller.

## What works

- The stored cursor is correct and matches the committed state after every
  phase-mode commit.
- `readWatermarksOrNull` correctly distinguishes absent metadata from a real
  zero; the migration-v5 gate (`readSchemaVersion(db) >= 5`) ensures legacy
  stores are never misread.

## What is broken or missing for an AI agent

- **F1 (High):** the cursor has no authoritative reader. A published reader
  (`RunStore.readAppendWatermarks`) is dead in production, so the "authoritative"
  cursor is not consumed anywhere except the writer that produces it.
- **F5 (Low):** `readWatermarks` collapses "no `run_meta` row" to a plausible
  zero. A future tool using the documented helper could report `{0,0}` for a run
  that has never been created, masquerading as "nothing committed". Production
  code should use `readWatermarksOrNull`.

## Fix

- Wire `readAppendWatermarks` into the read surface (see
  [01-orientation.md](01-orientation.md)).
- Document `readWatermarksOrNull` in `lat.md/persistence-formats.md#Snapshot
  storage module` and deprecate/guard `readWatermarks` so callers that display a
  cursor cannot silently get zero.

