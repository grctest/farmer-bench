# Verification

## What was verified

- `commitPhaseImpl` wraps day-log append, snapshot write (which includes ledger/event append and watermark update), transcript append and pruning in one `db.transaction` (`src/farmbench/persistence/run-store.ts:1178-1210`).
- `readWatermarks` reads `posting_watermark`/`event_watermark` from `run_meta` (`snapshot-storage.ts:111-126`); `writeWatermarks` updates the same row (`129-140`); the row is created at run open (`run-store.ts:329-331`) and the columns are added by migration v5 (`migrations.ts:120-121`).
- Rollback resets both watermarks to 0 and retains ledger/event rows; the rescan comment states the intent (`run-store.ts:1076-1124`, especially `1112-1114`).
- Inserts are content-addressed with conflict verification (`snapshot-storage.ts:164-220`), so rescan is idempotent for unchanged rows.
- Replay reads are ordered deterministically and keyed by unique ids (`snapshot-storage.ts:266-284`; `replay-cursor.ts:75-102, 174-311`).

## What was not verified

- No 365-day run or rollback scenario was executed; all results are `source-verified`.
- The id-collision behavior after rollback (F-07-3) is inferred from the conflict check and the id-generation convention; it was not reproduced.
- No concurrency test was run; the single-writer transaction is assumed from SQLite semantics and the surrounding semaphore, not measured.

## Queries used

- `grep readWatermarks|writeWatermarks|persistLedgerAndEvents|BEGIN|COMMIT|ROLLBACK|transaction|run_meta src/farmbench/persistence/run-store.ts`
- `grep row_hash src/farmbench/persistence`
- `read src/farmbench/persistence/snapshot-storage.ts`
- `read src/farmbench/runner/session-commit.ts`
- `read src/farmbench/runner/replay-cursor.ts`
- `read src/farmbench/persistence/migrations.ts` (155-205)

## Evidence summary

| Claim | Class | Evidence |
|---|---|---|
| Cursor and rows commit atomically | source-verified | run-store.ts:1192-1210 |
| Cursor is authoritative committed count | source-verified | snapshot-storage.ts:111-140, 222-229 |
| Rollback resets cursor, retains rows | source-verified | run-store.ts:1102-1124 |
| Rescan is idempotent for unchanged rows | source-verified | snapshot-storage.ts:166-220 |
| Cursor is not row identity | source-verified | snapshot-storage.ts:151-160, 184 |
| Cursor not agent-visible | source-verified | no tool/observation consumer |

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Enhancement pass

Re-verified on the current tree, with no bash, no test run and no dispatcher probe.

- Re-verified in source: `persistLedgerAndEvents` still derives its start indexes from array lengths and writes the new lengths (`snapshot-storage.ts:155-160,184-229`); `readWatermarks`/`writeWatermarks` are unchanged (`111-140`); rollback still retains ledger/event rows and zeroes both watermarks (`run-store.ts:1102-1114`); `commitPhaseImpl` still snapshots only on phase mode, tick 0, Night or the year-boundary tick (`1196-1203`); the store default is `'phase'` (`run-store.ts:296`) while season attempts use `'nightly'` (`season/attempt.ts:445`).
- Re-traced consumers: `readLedgerEvidence` is used only by the operator dashboard (`src/_elysia/app/src/routes/runs.ts:112-117,490`); event evidence is used by the dashboard (`491-496`) and the `timeline` CLI (`cli/commands/timeline.ts:38-42`); replay frames do not read the ledger/event tables.
- Re-checked id generation: `LedgerState.nextPostingSequence` is persisted and restored with the snapshot (`engine/ledger.ts:203-253`), which makes the post-rollback id collision in F-07-3 deterministic.
- Could not verify: any 365-day run, rollback scenario or concurrency behaviour at runtime. All claims remain `source-verified`.

Queries used in this pass:

- `read src/farmbench/persistence/snapshot-storage.ts`
- `read src/farmbench/persistence/run-store.ts` (300-419, 450-589, 850-929, 980-1129, 1170-1237)
- `read src/farmbench/engine/ledger.ts` (140-254)
- `read src/farmbench/cli/commands/timeline.ts`
- `grep watermark|Watermark src/farmbench/tools`, `grep watermark src/farmbench/engine/observe.ts`
- `grep readLedgerRows|readEventRows|readLedgerEvidence|readEventEvidence src/farmbench`
- `grep listEventEvidenceWithSeq|readEventEvidenceWithSeq src`
- `grep snapshotMode src/farmbench/**/*.ts`

Evidence classes: all re-verified claims are `source-verified`; none is `runtime-probed` or `committed-artifact`.
